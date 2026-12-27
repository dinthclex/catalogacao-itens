// o Vite 8 pede Node 20.19 ou mais novo da linha 20, ou 22.12 em diante
var v = process.versions.node.split('.').map(Number);
if (!((v[0] === 20 && v[1] >= 19) || (v[0] === 22 && v[1] >= 12) || v[0] > 22)) {
  console.log('O Node.js deste computador (' + process.versions.node + ') e antigo para o Vite. Instale a versao LTS atual: https://nodejs.org');
  process.exit(1);
}
