/* comum/opcoes.js: a lista de opções do compositor, num lugar só.
 * É lida pelo terminal (compor.mjs), pelo vite.config.js, pelo programa e pela página. Por isso é um script comum, sem import nem export:
 * no Node ele entra com import './comum/opcoes.js'; na página, com <script src>, inclusive em file:///. */
(function (raiz) {
  'use strict';
  const GRUPOS = [
    { id: 'projeto', rotulo: 'Projeto', texto: 'Qual pasta vai ser composta e onde fica o resultado.' },
    { id: 'abertura', rotulo: 'Como abrir', texto: 'Por duplo clique (file:///), por servidor, ou pelos dois.' },
    { id: 'js', rotulo: 'JavaScript', texto: 'Quantos arquivos o navegador pede ao abrir e quanto o código encolhe.' },
    { id: 'pagina', rotulo: 'CSS e HTML', texto: 'Folhas de estilo juntas e página sem comentários.' },
    { id: 'arquivos', rotulo: 'Arquivos copiados', texto: 'Imagens, modelos e pastas que acompanham o código.' },
    { id: 'offline', rotulo: 'Uso sem internet', texto: 'O service worker, que guarda o app no navegador.' },
    { id: 'publicar', rotulo: 'Publicação', texto: 'Arquivos extras para o lugar onde o projeto vai ficar.' },
    { id: 'conferir', rotulo: 'Conferência', texto: 'Testes feitos no resultado antes de entregar.' }
  ];
  /* tipo: texto | numero | sim | escolha | lista.  avancada: fica recolhida nas telas.  */
  const OPCOES = [
    { id: 'projeto', grupo: 'projeto', tipo: 'texto', padrao: '../..', rotulo: 'Pasta do projeto', texto: 'A pasta que tem a página inicial. Nada dentro dela é alterado: o resultado sai em outra pasta.', pasta: true },
    { id: 'entrada', grupo: 'projeto', tipo: 'lista', padrao: ['index.html'], rotulo: 'Páginas de entrada', texto: 'Páginas que terão os scripts empacotados, uma por linha. As outras páginas do projeto são copiadas como estão.' },
    { id: 'saida', grupo: 'projeto', tipo: 'texto', padrao: 'dist', rotulo: 'Pasta de saída', texto: 'Relativa à pasta do projeto. Só é esvaziada se tiver sido criada por esta ferramenta; se tiver outra coisa dentro, a composição para e avisa.' },
    { id: 'configDoProjeto', grupo: 'projeto', tipo: 'sim', padrao: false, avancada: true, rotulo: 'Usar o vite.config do projeto', texto: 'Para projetos que já usam Vite (React, Vue, Svelte). Os plugins deles passam a valer aqui. Esse arquivo é código e será executado: ligue só em projetos seus.' },

    { id: 'fileUrl', grupo: 'abertura', tipo: 'sim', padrao: true, rotulo: 'Funcionar em file:///', texto: 'O resultado abre com duplo clique no index.html, sem servidor, e também abre em qualquer servidor. Desligado, módulos ES continuam como módulos e são divididos sob demanda, mas aí é preciso um servidor.' },
    { id: 'base', grupo: 'abertura', tipo: 'texto', padrao: './', avancada: true, rotulo: 'Endereço base', texto: './ serve para qualquer pasta ou subpasta, como no GitHub Pages. Um caminho fixo, como /app/, só vale com file:/// desligado.' },

    { id: 'empacotar', grupo: 'js', tipo: 'escolha', padrao: 'pacotes', rotulo: 'Divisão do código', texto: 'Como os scripts da página são juntados.', escolhas: [
      ['pacotes', 'Em pacotes', 'Alguns arquivos de tamanho parecido, baixados ao mesmo tempo. É o melhor para publicar.'],
      ['unico', 'Um arquivo só', 'Um .js com tudo. Simples de guardar; pior para baixar, porque qualquer mudança obriga a baixar tudo de novo.'],
      ['embutido', 'Dentro do HTML', 'Código e estilos dentro da própria página. Imagens e outros arquivos continuam ao lado.'],
      ['nao', 'Não juntar', 'Mantém um arquivo por script e só compacta cada um.']] },
    { id: 'tamanhoPacote', grupo: 'js', tipo: 'numero', padrao: 2, min: 0.05, max: 50, passo: 0.25, unidade: 'MB', depende: ['empacotar', 'pacotes'], rotulo: 'Tamanho de cada pacote', texto: 'Tamanho aproximado depois de compactar o código. Pacotes menores são mais pedidos; maiores aproveitam menos o cache quando algo muda.' },
    { id: 'compactar', grupo: 'js', tipo: 'escolha', padrao: 'seguro', rotulo: 'Compactação do código', texto: 'Quanto o texto do código encolhe.', escolhas: [
      ['nada', 'Nenhuma', 'Só junta. Bom para procurar um defeito.'],
      ['seguro', 'Segura', 'Tira comentários e espaços. Os nomes e a lógica ficam iguais.'],
      ['sintaxe', 'Sintaxe', 'Além disso, reescreve trechos numa forma mais curta e equivalente.'],
      ['completo', 'Completa', 'Além disso, encurta nomes de variáveis internas. Arquivos que leem o texto das próprias funções ficam na segura.']] },
    { id: 'isolarErros', grupo: 'js', tipo: 'sim', padrao: true, avancada: true, rotulo: 'Um erro não derruba os outros', texto: 'Com scripts soltos, o erro de um não impede os seguintes. Ligado, isso continua valendo dentro de um pacote.' },
    { id: 'mapas', grupo: 'js', tipo: 'sim', padrao: false, avancada: true, rotulo: 'Mapas de código', texto: 'Gera arquivos .map, que fazem o depurador do navegador mostrar o código original. Quem abrir o site também poderá vê-lo.' },
    { id: 'alvo', grupo: 'js', tipo: 'escolha', padrao: 'esnext', avancada: true, rotulo: 'Navegadores (módulos e CSS)', texto: 'Traduz módulos ES e CSS para navegadores antigos. Scripts comuns não são traduzidos.', escolhas: [
      ['esnext', 'Atuais', 'Sem tradução.'], ['es2022', 'De 2022 em diante', ''], ['es2020', 'De 2020 em diante', '']] },
    { id: 'soltos', grupo: 'js', tipo: 'lista', padrao: [], avancada: true, rotulo: 'Scripts que ficam de fora', texto: 'Caminhos que não devem entrar nos pacotes, um por linha. Scripts que procuram a si mesmos na página já ficam de fora sozinhos.' },

    { id: 'juntarCss', grupo: 'pagina', tipo: 'sim', padrao: true, rotulo: 'Juntar as folhas de estilo', texto: 'As folhas locais da página viram uma só, na mesma ordem. As imagens citadas nelas são levadas junto.' },
    { id: 'compactarCss', grupo: 'pagina', tipo: 'sim', padrao: true, rotulo: 'Compactar o CSS', texto: 'Tira espaços e comentários e encurta valores.', depende: ['juntarCss', true] },
    { id: 'embutirAte', grupo: 'pagina', tipo: 'numero', padrao: 4, min: 0, max: 500, passo: 1, unidade: 'KB', avancada: true, rotulo: 'Embutir imagens do CSS até', texto: 'Imagens menores que isto entram no próprio CSS e poupam um pedido cada. Zero desliga.' },
    { id: 'limparHtml', grupo: 'pagina', tipo: 'sim', padrao: true, rotulo: 'Tirar comentários do HTML', texto: 'Só os comentários. O texto e os espaços entre elementos não mudam.' },

    { id: 'copiar', grupo: 'arquivos', tipo: 'escolha', padrao: 'tudo', rotulo: 'Outros arquivos do projeto', texto: 'O que não é script nem estilo da página.', escolhas: [
      ['tudo', 'Copiar', 'Leva tudo, menos o que estiver na lista abaixo. É o certo para projetos que carregam arquivos enquanto rodam.'],
      ['nada', 'Não copiar', 'Só o que o Vite encontrar sozinho. Para projetos feitos com Vite.']] },
    { id: 'excluir', grupo: 'arquivos', tipo: 'lista', padrao: ['.git/', '.github/', '.vscode/', '.idea/', 'node_modules/', 'tools/', '**/node_modules/', '**/.DS_Store', '**/Thumbs.db'], rotulo: 'Deixar de fora', texto: 'Um por linha. Pasta termina com barra; * vale por qualquer trecho de nome e ** por qualquer pasta. Senhas e chaves (.env, .pem, .key, config.php) nunca são copiadas.' },
    { id: 'originais', grupo: 'arquivos', tipo: 'sim', padrao: false, rotulo: 'Levar também os scripts originais', texto: 'Os arquivos soltos vão ao lado, sem serem carregados na abertura. Necessário quando o projeto lê o próprio código, por exemplo para se exportar.' },

    { id: 'sw', grupo: 'offline', tipo: 'escolha', padrao: 'adaptar', rotulo: 'Service worker', texto: 'O arquivo que permite abrir o site sem internet.', escolhas: [
      ['adaptar', 'Adaptar o do projeto', 'Troca, na lista dele, os scripts soltos pelos pacotes e renova o nome do cache a cada composição. Sem service worker no projeto, não faz nada.'],
      ['gerar', 'Criar um simples', 'Guarda a página e os pacotes. Só se o projeto ainda não tiver um.'],
      ['manter', 'Copiar sem mexer', ''], ['remover', 'Não levar', '']] },
    { id: 'arquivoSw', grupo: 'offline', tipo: 'texto', padrao: 'sw.js', avancada: true, rotulo: 'Arquivo do service worker', texto: 'Caminho a partir da pasta do projeto.' },

    { id: 'comprimidos', grupo: 'publicar', tipo: 'escolha', padrao: 'nao', rotulo: 'Cópias já comprimidas', texto: 'Para servidores que entregam arquivos .gz ou .br prontos (Nginx, Caddy). GitHub Pages e Netlify comprimem sozinhos.', escolhas: [
      ['nao', 'Não gerar', ''], ['gzip', 'Gzip (.gz)', ''], ['brotli', 'Brotli (.br)', ''], ['ambos', 'As duas', '']] },
    { id: 'nojekyll', grupo: 'publicar', tipo: 'sim', padrao: true, rotulo: 'Preparar para o GitHub Pages', texto: 'Cria o arquivo .nojekyll. Sem ele, o GitHub Pages ignora arquivos e pastas que começam com _.' },
    { id: 'dominio', grupo: 'publicar', tipo: 'texto', padrao: '', avancada: true, rotulo: 'Domínio próprio', texto: 'Cria o arquivo CNAME do GitHub Pages. Exemplo: app.exemplo.com.br' },
    { id: 'cabecalhos', grupo: 'publicar', tipo: 'escolha', padrao: 'nao', avancada: true, rotulo: 'Regras de cache do servidor', texto: 'Os pacotes têm um código no nome que muda com o conteúdo; o navegador pode guardá-los por um ano.', escolhas: [
      ['nao', 'Não gerar', ''], ['netlify', 'Netlify e Cloudflare (_headers)', ''], ['apache', 'Apache (.htaccess)', 'Na pasta dos pacotes.']] },
    { id: 'pagina404', grupo: 'publicar', tipo: 'sim', padrao: false, avancada: true, rotulo: 'Página 404 igual à inicial', texto: 'Para sites de página única com endereços próprios, como /produtos/12.' },
    { id: 'zip', grupo: 'publicar', tipo: 'sim', padrao: false, rotulo: 'Gerar também um .zip', texto: 'Um arquivo com tudo, ao lado da pasta de saída.' },

    { id: 'conferir', grupo: 'conferir', tipo: 'escolha', padrao: 'arquivos', rotulo: 'O que conferir no fim', texto: 'Se algo não bater, a composição termina com aviso e diz o que foi.', escolhas: [
      ['nao', 'Nada', ''],
      ['arquivos', 'Os arquivos', 'Relê cada pacote e confere se tudo o que a página pede existe.'],
      ['navegador', 'Os arquivos e o navegador', 'Além disso, abre o original e o composto no Chrome ou Edge instalado, sem mostrar janela, e compara erros, variáveis globais e tempo.']] }
  ];
  const POR_ID = Object.create(null); OPCOES.forEach((o) => { POR_ID[o.id] = o; });

  function padroes() { const r = {}; OPCOES.forEach((o) => { r[o.id] = Array.isArray(o.padrao) ? o.padrao.slice() : o.padrao; }); return r; }

  /** confere e converte um valor vindo do terminal, de um perfil ou de uma tela; erro com texto claro se não servir */
  function converter(id, v) {
    const o = POR_ID[id]; if (!o) throw new Error('Opção desconhecida: ' + id);
    if (o.tipo === 'sim') { if (typeof v === 'boolean') return v; const s = String(v).toLowerCase(); if (/^(sim|s|true|1|ligado)$/.test(s)) return true; if (/^(nao|não|n|false|0|desligado)$/.test(s)) return false; throw new Error(o.rotulo + ': use sim ou nao'); }
    if (o.tipo === 'numero') { const n = Number(String(v).replace(',', '.')); if (!isFinite(n) || n < o.min || n > o.max) throw new Error(o.rotulo + ': use um número de ' + String(o.min).replace('.', ',') + ' a ' + o.max); return n; }
    if (o.tipo === 'escolha') { const s = String(v); if (!o.escolhas.some((e) => e[0] === s)) throw new Error(o.rotulo + ': use ' + o.escolhas.map((e) => e[0]).join(', ')); return s; }
    if (o.tipo === 'lista') return (Array.isArray(v) ? v : String(v).split(/[\n,;]/)).map((x) => String(x).trim()).filter(Boolean);
    return String(v).trim();
  }
  /** junta camadas (padrões, perfil, terminal) já convertidas. `ajustes` e `listas` são só de perfil: não têm campo nas telas. */
  function juntar(...camadas) {
    const r = padroes(); r.ajustes = []; r.listas = [];
    camadas.forEach((c) => { Object.keys(c || {}).forEach((k) => {
      if (k === 'ajustes' || k === 'listas') { if (Array.isArray(c[k])) r[k] = c[k]; return; }
      if (/^(nome|descricao|\$.*|_.*)$/.test(k)) return;
      r[k] = converter(k, c[k]);
    }); });
    return r;
  }
  const kebab = (id) => id.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
  const aspas = (s) => (/^[\w./:@%+,=~-]+$/.test(s) ? s : '"' + s.replace(/"/g, '\\"') + '"');
  /** só o que difere da base, no formato do terminal */
  function argumentos(cfg, base) {
    base = base || padroes(); const r = [];
    OPCOES.forEach((o) => {
      const v = cfg[o.id]; if (v === undefined || JSON.stringify(v) === JSON.stringify(base[o.id])) return;
      if (o.tipo === 'sim') r.push('--' + kebab(o.id) + '=' + (v ? 'sim' : 'nao')); else r.push('--' + kebab(o.id) + '=' + aspas(Array.isArray(v) ? v.join(',') : String(v)));
    });
    return r;
  }
  raiz.COMPOR = { GRUPOS, OPCOES, POR_ID, padroes, converter, juntar, argumentos, kebab };
})(typeof globalThis !== 'undefined' ? globalThis : window);
