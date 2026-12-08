<?php
// server/carga-rapida.php — [322ª] CARGA RÁPIDA DO APP POR SERVIDOR PHP (usado por ../index.php e por pacote.php).
//
// Pedido verbatim: "Sobre rodar o app com um servidor, agora. Teste usando um servidor PHP. Demora demais para aparecer ao
// menos a tela inicial do app. Olhei na janela preta do PHP e ele fica carregando todos os .js enquanto isso. Quando o app
// estiver rodando por um servidor, deve haver alguma otimização para isso. Os arquivos devem ir sendo carregados em segundo
// plano para não travar a abertura do app."
//
// POR QUE ERA LENTO: o index.html tem ~620 tags <script src>. Por file:/// o navegador lê cada uma do disco na hora; por um
// servidor, cada uma vira um pedido HTTP. O servidor embutido do PHP ("php -S") atende UM pedido por vez (é de uma thread só;
// a variável PHP_CLI_SERVER_WORKERS que abriria mais processos não existe no Windows) e ainda escreve uma linha na janela preta
// por pedido — 620 pedidos em fila, cada um com o custo fixo de abrir o arquivo e logar.
//
// O QUE ESTE ARQUIVO FAZ: lê o index.html (que continua sendo o único lugar com a lista dos scripts — nada duplicado) e junta
// as tags <script src> SEGUIDAS em poucos PACOTES (~2 MB cada). ../index.php troca cada sequência por UMA tag
// <script src="server/pacote.php?g=N&h=HASH">, e pacote.php devolve os arquivos daquele grupo. Cada arquivo continua sendo
// executado como um <script> separado (ver CargaPacotes.r no index.php): um erro num arquivo não derruba os outros, as
// declarações globais (const/let/class) continuam valendo entre arquivos, e o console/DevTools mostra o nome verdadeiro de cada
// arquivo (//# sourceURL). O HASH muda quando qualquer arquivo do grupo muda (data + tamanho), então o pacote pode ficar em
// cache "para sempre" no navegador e no service worker sem nunca servir código velho.
// Só lê arquivos .js de dentro da pasta do app (nada fora dela, nada que não seja .js).

const CR_FORMATO = 3;                 // muda se o formato do pacote mudar (invalida todos os caches)
const CR_MAX_BYTES = 2200000;         // tamanho-alvo de cada pacote
const CR_MAX_ARQUIVOS = 90;

function cr_raiz() { return dirname(__DIR__); }

function cr_ler_index() {
  $p = cr_raiz() . DIRECTORY_SEPARATOR . 'index.html';
  return is_file($p) ? file_get_contents($p) : false;
}

/** Caminho relativo seguro (só .js, só dentro da pasta do app). Devolve o caminho absoluto ou null. */
function cr_caminho_seguro($rel) {
  $rel = str_replace('\\', '/', (string) $rel);
  if ($rel === '' || strpos($rel, '..') !== false || $rel[0] === '/' || preg_match('/^[a-z]+:/i', $rel)) return null;
  if (!preg_match('/\.js$/i', parse_url($rel, PHP_URL_PATH) ?: '')) return null;
  $abs = cr_raiz() . '/' . (parse_url($rel, PHP_URL_PATH) ?: '');
  return is_file($abs) ? $abs : null;
}

/** Analisa o index.html: devolve ['partes' => [...], 'grupos' => [[arquivos...], ...]].
 *  partes: lista de ['html' => texto] e ['grupo' => indice], na ordem do documento. Só mexe no <body>. */
function cr_analisar($html) {
  $iBody = stripos($html, '<body');
  if ($iBody === false) return null;
  $cab = substr($html, 0, $iBody);
  $corpo = substr($html, $iBody);
  $re = '/<!--[\s\S]*?-->|<script\s+src="([^"<>]+)"\s*>\s*<\/script>/i';
  preg_match_all($re, $corpo, $m, PREG_OFFSET_CAPTURE | PREG_SET_ORDER);
  $partes = [['html' => $cab]];
  $grupos = [];
  $pos = 0; $run = null; $runBytes = 0; $pendenteComentarios = '';
  $fecharRun = function () use (&$run, &$grupos, &$partes, &$runBytes) {
    if ($run !== null && count($run)) { $grupos[] = $run; $partes[] = ['grupo' => count($grupos) - 1]; }
    $run = null; $runBytes = 0;
  };
  foreach ($m as $tok) {
    $txt = $tok[0][0]; $off = $tok[0][1];
    $entre = substr($corpo, $pos, $off - $pos);
    $pos = $off + strlen($txt);
    $ehScript = isset($tok[1]) && $tok[1][1] >= 0;
    if (trim($entre) !== '') {           // marcação de verdade entre os tokens: fecha a sequência e mantém a marcação
      $fecharRun();
      $partes[] = ['html' => $pendenteComentarios . $entre]; $pendenteComentarios = '';
    } else if ($run === null) {
      $pendenteComentarios .= $entre;
    }
    if (!$ehScript) {                    // comentário: dentro de uma sequência some; fora dela fica onde está
      if ($run === null) $pendenteComentarios .= $txt;
      continue;
    }
    $src = $tok[1][0];
    if (!cr_caminho_seguro($src)) {      // script externo que não dá para empacotar (http, sem arquivo…): fica como está
      $fecharRun();
      $partes[] = ['html' => $pendenteComentarios . $txt]; $pendenteComentarios = '';
      continue;
    }
    if ($run === null) {
      if ($pendenteComentarios !== '') { $partes[] = ['html' => $pendenteComentarios]; $pendenteComentarios = ''; }
      $run = [];
    }
    $tam = @filesize(cr_caminho_seguro($src)) ?: 0;
    if (count($run) && ($runBytes + $tam > CR_MAX_BYTES || count($run) >= CR_MAX_ARQUIVOS)) { $fecharRun(); $run = []; }
    $run[] = $src; $runBytes += $tam;
  }
  $fecharRun();
  $partes[] = ['html' => $pendenteComentarios . substr($corpo, $pos)];
  return ['partes' => $partes, 'grupos' => $grupos];
}

/** Hash de um grupo: muda quando qualquer arquivo dele muda (data/tamanho) ou quando a lista muda. */
function cr_hash_grupo($arquivos) {
  $s = CR_FORMATO . '|';
  foreach ($arquivos as $a) { $p = cr_caminho_seguro($a); $s .= $a . ':' . ($p ? (filemtime($p) . '.' . filesize($p)) : 'x') . '|'; }
  return substr(md5($s), 0, 16);
}
