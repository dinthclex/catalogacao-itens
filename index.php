<?php
// index.php — [322ª] ABERTURA RÁPIDA quando o app roda por um servidor PHP ("php -S", XAMPP, Apache+PHP…).
// Ao abrir http://SEU-PC:8000/ o servidor do PHP procura primeiro o index.php (depois o index.html). Este arquivo entrega o
// MESMO index.html, só que com as ~620 tags <script> juntadas em poucos pacotes (ver server/carga-rapida.php): a tela de
// abertura aparece logo e o resto chega em poucos pedidos, mostrando o progresso. Por file:/// nada disto é usado (o
// navegador abre o index.html direto), e o index.html continua sendo a única lista dos scripts.
// Escapes: "?carga=normal" abre o index.html original (um pedido por arquivo); qualquer falha aqui também cai nele.
require __DIR__ . '/server/carga-rapida.php';

function cr_entregar_original() {
  header('Content-Type: text/html; charset=utf-8');
  header('Cache-Control: no-cache');
  readfile(__DIR__ . '/index.html');
  exit;
}

if (isset($_GET['carga']) && $_GET['carga'] === 'normal') cr_entregar_original();
$html = cr_ler_index();
if ($html === false) { http_response_code(500); echo 'index.html não encontrado.'; exit; }
$a = cr_analisar($html);
if (!$a || !count($a['grupos'])) cr_entregar_original();

$total = count($a['grupos']);
$runtime = <<<'JS'
<div id="carga-splash" class="carga-splash" role="status" aria-live="polite"><div class="carga-splash-cx">
  <div class="carga-splash-t">📦 Catalogação de Itens</div>
  <div class="carga-splash-s" id="carga-splash-s">Abrindo pelo servidor…</div>
  <div class="carga-splash-b"><div id="carga-splash-f"></div></div>
</div></div>
<style>
.carga-splash{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:#0f1216;color:#e6ebf5;font:14px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;transition:opacity .25s}
.carga-splash.sai{opacity:0;pointer-events:none}
.carga-splash-cx{width:min(360px,80vw);text-align:center}
.carga-splash-t{font-size:20px;font-weight:600;margin-bottom:10px}
.carga-splash-s{color:#9aa6bf;font-size:12.5px;margin-bottom:12px;min-height:1.3em}
.carga-splash-b{height:6px;border-radius:3px;background:#262d3b;overflow:hidden}
#carga-splash-f{height:100%;width:3%;background:linear-gradient(90deg,#4f8cff,#7ce0ff);transition:width .2s}
</style>
<script>
/* [322ª] CargaPacotes — recebe os pacotes do server/pacote.php e executa cada arquivo como um <script> próprio, na ordem do index.html. */
window.CARGA_PACOTES_ATIVA = true;
window.CargaPacotes = (function () {
  var total = __TOTAL__, feitos = 0, arquivos = 0, falhas = [], t0 = Date.now();
  function abs(src) { try { return new URL(src, location.href).href; } catch (e) { return src; } }
  function mostrar() {
    var frac = Math.max(0.03, feitos / total), s = document.getElementById('carga-splash-s'), f = document.getElementById('carga-splash-f');
    if (f) f.style.width = Math.round(frac * 100) + '%';
    if (s) s.textContent = feitos < total ? ('Abrindo pelo servidor… parte ' + (feitos + 1) + ' de ' + total + ' (' + arquivos + ' arquivos)') : 'Montando a tela…';
    var b = document.getElementById('boot-bar'); if (b) { var l = b.querySelector('.boot-bar-label'); if (l) l.textContent = 'Carregando o app… ' + Math.round(frac * 100) + '%'; }
  }
  document.addEventListener('DOMContentLoaded', function () {
    if (falhas.length) {
      var k = 'carga322.voltou'; var ja = false; try { ja = sessionStorage.getItem(k) === '1'; sessionStorage.setItem(k, '1'); } catch (e) {}
      console.error('[carga] pacote(s) que falharam: ' + falhas.join(', ') + ' — abrindo o index.html normal.');
      if (!ja) { location.replace('index.html?carga=normal'); return; }
    }
    console.log('[carga] ' + arquivos + ' arquivos em ' + total + ' pacotes, ' + (Date.now() - t0) + ' ms.');
    var sp = document.getElementById('carga-splash'); if (sp) { sp.classList.add('sai'); setTimeout(function () { sp.remove(); }, 400); }
  });
  return {
    total: total,
    r: function (src, code) {
      if (code == null) { console.error('[carga] arquivo não encontrado: ' + src); return; }
      var s = document.createElement('script'); s.setAttribute('data-src', src);
      s.text = code + '\n//# sourceURL=' + abs(src);
      var ref = document.currentScript;
      if (ref && ref.parentNode) ref.parentNode.insertBefore(s, ref); else document.head.appendChild(s);
      arquivos++;
    },
    fim: function () { feitos++; mostrar(); },
    falhou: function (g) { falhas.push(g); feitos++; mostrar(); },
    estado: function () { return { total: total, feitos: feitos, arquivos: arquivos, falhas: falhas.slice(), ms: Date.now() - t0 }; }
  };
})();
</script>
JS;
$runtime = str_replace('__TOTAL__', (string) $total, $runtime);

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-cache');
$primeiro = true;
foreach ($a['partes'] as $p) {
  if (isset($p['html'])) { echo $p['html']; continue; }
  $g = $p['grupo'];
  if ($primeiro) { echo $runtime, "\n"; $primeiro = false; }
  $h = cr_hash_grupo($a['grupos'][$g]);
  echo '<script src="server/pacote.php?g=', $g, '&amp;h=', $h, '" onerror="CargaPacotes.falhou(', $g, ')"></script>', "\n";
}
