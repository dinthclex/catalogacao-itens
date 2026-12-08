<?php
// server/pacote.php?g=N&h=HASH — [322ª] devolve o grupo N de scripts do index.html num só pedido (ver carga-rapida.php e ../index.php).
// Cada arquivo vai como CargaPacotes.r("caminho", "código") e é executado como um <script> separado na página.
// Com o HASH certo o pacote é imutável (o hash muda quando qualquer arquivo dele muda): cache longo no navegador e no service worker.
require __DIR__ . '/carga-rapida.php';

header('Content-Type: application/javascript; charset=utf-8');
header('X-Content-Type-Options: nosniff');
$html = cr_ler_index();
$a = $html === false ? null : cr_analisar($html);
$g = isset($_GET['g']) ? (int) $_GET['g'] : -1;
if (!$a || $g < 0 || $g >= count($a['grupos'])) { http_response_code(404); echo '/* pacote inexistente */'; exit; }
$arquivos = $a['grupos'][$g];
$hash = cr_hash_grupo($arquivos);
$pedido = isset($_GET['h']) ? (string) $_GET['h'] : '';
if ($pedido === $hash) header('Cache-Control: public, max-age=31536000, immutable');
else header('Cache-Control: no-cache');
header('ETag: "' . $hash . '"');
if (isset($_SERVER['HTTP_IF_NONE_MATCH']) && trim($_SERVER['HTTP_IF_NONE_MATCH'], '" ') === $hash) { http_response_code(304); exit; }

// gzip quando o navegador aceita (faz diferença no celular pela rede Wi-Fi: ~4x menos bytes)
$gz = function_exists('gzencode') && isset($_SERVER['HTTP_ACCEPT_ENCODING']) && strpos($_SERVER['HTTP_ACCEPT_ENCODING'], 'gzip') !== false;
$flags = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE;
$saida = "/* pacote " . ($g + 1) . " de " . count($a['grupos']) . " — " . count($arquivos) . " arquivos (server/pacote.php) */\n";
foreach ($arquivos as $src) {
  $p = cr_caminho_seguro($src);
  $codigo = $p ? file_get_contents($p) : null;
  if ($codigo !== null && substr($codigo, 0, 3) === "\xEF\xBB\xBF") $codigo = substr($codigo, 3);   // tira o BOM
  $js = json_encode($codigo, $flags); if ($js === false) $js = "null";
  $saida .= "CargaPacotes.r(" . json_encode($src, $flags) . "," . $js . ");\n";
}
$saida .= "CargaPacotes.fim(" . $g . ");\n";
if ($gz) { header('Content-Encoding: gzip'); header('Vary: Accept-Encoding'); $saida = gzencode($saida, 5); }
header('Content-Length: ' . strlen($saida));
echo $saida;
