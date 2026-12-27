/* pagina/perfil.js: cópia do perfil projetos/catalogacao-itens.json, para a página aberta em file:/// */
window.COMPOR_PERFIL = {
 "nome": "Catalogação de Itens",
 "descricao": "O app de exemplo: scripts comuns, abre em file:///, lê o próprio código para se exportar.",
 "projeto": "../..",
 "saida": "dist",
 "originais": true,
 "soltos": [
  "assets/modelos/js/",
  "js/padroes-app.js",
  "js/padroes/"
 ],
 "excluir": [
  ".git/",
  ".github/",
  ".vscode/",
  ".idea/",
  "**/node_modules/",
  "tools/",
  "dist/",
  "storage/",
  "server/storage/",
  "index.php",
  "*.zip",
  "**/.DS_Store",
  "**/Thumbs.db"
 ],
 "listas": [
  "js/lista-arquivos-app.js"
 ],
 "ajustes": [
  {
   "arquivo": "js/exportar-app.js",
   "motivo": "exportar pelo servidor usa os arquivos originais",
   "de": "const r = await fetch(p, { cache: 'no-store' });",
   "para": "const r = await fetch(COMPOR_PRODUCAO.originais[p] || p, { cache: 'no-store' });"
  },
  {
   "arquivo": "js/exportar-app.js",
   "motivo": "exportar pela pasta usa os arquivos originais",
   "de": "const h = arquivos.get(raiz + p);",
   "para": "const h = arquivos.get(raiz + COMPOR_PRODUCAO.originais[p]) || arquivos.get(raiz + p);"
  },
  {
   "arquivo": "js/exportar-app.js",
   "motivo": "os pacotes não entram no que é exportado",
   "de": "caminhos: lista.map(([p]) => p),",
   "para": "caminhos: lista.map(([p]) => p).filter((p) => !/^pacotes\\/|\\.original\\.(html|js)$|^\\.(compor\\.json|nojekyll)$/.test(p)),"
  },
  {
   "arquivo": "js/abertura-rapida.js",
   "motivo": "o progresso da abertura conta os pacotes",
   "de": "total = +(ls.get(CH_N) || 0) || 720",
   "para": "total = COMPOR_PRODUCAO.pacotes"
  },
  {
   "arquivo": "js/abertura-rapida.js",
   "motivo": "o progresso da abertura anda a cada pacote",
   "de": "if (!(lidos % 8)) progresso();",
   "para": "progresso();"
  }
 ]
};
