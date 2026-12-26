<?php
// receive.php — recebe os dados do app (POST JSON). Usos:
//   1) "salvar-item": salvamento automático de UM item por vez (chamado a cada
//      item confirmado na captura, se ativado nas configurações) — grava em
//      arquivo individual e/ou num único arquivo com o catálogo completo,
//      conforme o "modoArquivo" enviado pelo app. Vários PCs/celulares podem
//      chamar isso ao mesmo tempo com segurança: cada item tem um id
//      globalmente único (gerado no navegador), então dois aparelhos nunca
//      sobrescrevem o item um do outro — mesmo cadastrando o MESMO número de
//      patrimônio ao mesmo tempo, os dois catálogos ficam salvos separados.
//   2) "listar": usado pela sincronização entre aparelhos (sync.js) — devolve
//      os itens do catálogo central (catalogo-unico.json), opcionalmente só
//      os alterados a partir de um instante ("desde"), para cada aparelho
//      puxar o que os outros enviaram.
//   3) "salvar-preferencias" / "carregar-preferencias" — NOVO (03/09/2026),
//      mesma API de receive.js: configurações/opções de menu num arquivo
//      SEPARADO (preferencias-usuario.json) do catálogo de itens.
//   4) "salvar-backup-completo" / "carregar-backup-completo" — NOVO
//      (03/09/2026), mesma API de receive.js: espelha DB.exportAll() inteiro
//      (itens+tipos+setores+mapas+fotos+configurações) — "recuperar tudo"
//      se os dados do navegador forem apagados sem "exportar" antes.
//   5) "status-armazenamento" / "configurar-pasta-dados" — NOVO
//      (03/09/2026): consulta/altera a PASTA DE DADOS onde tudo acima é
//      gravado (padrão: server/dados/, configurável — ver pastaDadosAtual()
//      abaixo e config.json, mesmo arquivo/formato usado por receive.js).
//   6) envio em lote (email/backup manual) — mantém o comportamento anterior:
//      salva uma cópia e opcionalmente dispara email.
// Modo "servidor" é OPCIONAL — o app funciona inteiramente no navegador sem isto.
// Veja LEIA-ME-servidor.txt para instruções completas de instalação.
//
// IMPORTANTE: os cabeçalhos CORS/JSON abaixo vêm ANTES de qualquer outra coisa
// (inclusive antes de carregar config.php). Se isso viesse depois e config.php
// estivesse faltando ou desse erro, o PHP pararia ali sem nunca enviar o
// cabeçalho "Access-Control-Allow-Origin" — e o navegador reporta isso como um
// erro de CORS (mesmo o problema real sendo outro), fazendo o app "parar de
// funcionar" sem nenhuma mensagem clara. Por isso os headers vêm primeiro, e o
// config.php ausente também não derruba mais o script (vira apenas "sem email
// configurado").
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['erro' => 'Use POST']); exit; }

$configPath = __DIR__ . '/config.php';
if (file_exists($configPath)) {
  require_once $configPath;
} else {
  // Sem config.php ainda: salvamento automático e sincronização continuam
  // funcionando normalmente — só o envio automático de email fica desativado
  // até você criar o config.php (copie config.php.example e preencha).
  if (!defined('DESTINO_EMAIL')) define('DESTINO_EMAIL', '');
  if (!defined('EMAIL_REMETENTE')) define('EMAIL_REMETENTE', 'catalogo@localhost');
}

$raw = file_get_contents('php://input');
$data = json_decode($raw, true);
if (!$data) { http_response_code(400); echo json_encode(['erro' => 'JSON inválido']); exit; }

function slugify($str) {
  $s = preg_replace('/[^A-Za-z0-9_-]+/', '_', (string) $str);
  return trim($s, '_') ?: 'sem_id';
}

// NOVO (03/09/2026) — Pedido do usuário: "Quando o app estiver rodando em um
// servidor, deve guardar os arquivos em uma pasta dentro do app (esta pasta
// pode ser em outro lugar, deve ser possível configurar. Por padrão é em uma
// pasta dentro do app)." Mesma ideia/mesmo arquivo `config.json` (chave
// "pastaDados") já usado pela versão Node deste servidor (ver receive.js) —
// os dois falam o mesmo formato, então trocar de PHP pra Node (ou vice-
// versa) mantém a pasta configurada. Antes desta rodada, receive.php também
// não tinha as ações "salvar-preferencias"/"salvar-backup-completo" que
// receive.js já tinha (de uma rodada anterior) — adicionadas agora, pra as
// duas versões (Node/PHP) oferecerem exatamente a mesma API.
//
// NOVO (07/09/2026), pedido verbatim: "outputs/ [...] └── storage/ #
// Conteúdo persistido pelo usuário ├── 3d/ [...] ├── images/ [...] ├── text/
// [...] ├── raw/ [...] └── app/ # guarda arquivos de configuração". Antes
// desta rodada, a pasta de dados (padrão "dados/") guardava tudo solto,
// organizado por FUNCIONALIDADE (itens/, catalogo-unico.json, etc). Agora a
// pasta padrão passa a se chamar "storage/" e todo arquivo salvo é roteado
// pra uma subpasta por TIPO — decidido com o usuário (ver AskUserQuestion
// desta rodada):
//   1) "storage/" SUBSTITUI "dados/" por completo (não convive com ela) —
//      resposta do usuário: "Substitui por completo".
//   2) A configuração do PRÓPRIO servidor continua em `config.json` (não
//      "config.txt" — resposta do usuário: "para as configurações mantenha
//      o config.json e descarte a ideia de 'config.txt'"). Esse
//      `config.json` (a chave "pastaDados") continua fora de "storage/",
//      em `caminhoConfigJson()` (mesmo lugar de sempre, ao lado deste
//      arquivo) — e não dentro de "storage/app/": ele é quem DIZ onde
//      "storage/" está (inclusive se for um caminho totalmente customizado,
//      fora da pasta do app), então não pode morar dentro da própria pasta
//      que ele aponta (senão, pra achar a configuração seria preciso saber
//      antes onde procurar — dependência circular). "storage/app/" guarda,
//      em vez disso, as PREFERÊNCIAS do usuário salvas pelo app
//      (preferencias-usuario.json) — que são "configurações" no sentido do
//      pedido do usuário, só que não são o bootstrap do próprio servidor.
//   3) O comportamento rodando por "file:///" (sem servidor) NÃO muda —
//      resposta do usuário: "Continua como hoje: fica no IndexedDB +
//      download manual". Esta seção só afeta o modo servidor (PHP/Node).
// Ver migrarParaStorageSeNecessario() logo abaixo: cuida de servidores JÁ
// RODANDO com dados na antiga "dados/" pra ninguém perder arquivo nenhum
// na hora de atualizar (pedido verbatim: "como não dar problema quanto a
// perder arquivos?").
function caminhoConfigJson() { return __DIR__ . '/config.json'; }

function carregarConfigJson() {
  $p = caminhoConfigJson();
  if (!file_exists($p)) return [];
  $dado = json_decode(file_get_contents($p), true);
  return is_array($dado) ? $dado : [];
}

function salvarConfigJson($cfg) {
  file_put_contents(caminhoConfigJson(), json_encode($cfg, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
}

// As 5 subpastas por tipo dentro da pasta de dados (padrão "storage/", ou a
// pasta customizada em "pastaDados") — pedido verbatim do usuário (estrutura
// enviada por ele). Hoje só "text/", "raw/" e "app/" recebem arquivo de
// verdade (nenhuma função deste servidor grava .obj/.gltf/.png no disco
// ainda — fotos e modelos 3D continuam embutidos como base64/vértices
// dentro dos JSONs) — "3d/" e "images/" ficam criadas e vazias, prontas pra
// quando/se isso for implementado.
function subpastasStorage() { return ['3d', 'images', 'text', 'raw', 'app']; }

// NOVO (07/09/2026) — ver comentário grande acima. Roda em toda chamada
// (rápido: só verifica a existência de um arquivo-marcador) e, na PRIMEIRA
// vez depois desta atualização, reorganiza dados de uma instalação antiga
// automaticamente, sem exigir nenhuma ação manual da pessoa:
//   Passo 1 (só quando a pasta usada é a PADRÃO, sem "pastaDados"
//   customizado em config.json): se existir uma pasta antiga "dados/" com
//   arquivos dentro, e a nova pasta "storage/" ainda não existir (ou
//   estiver vazia), RENOMEIA "dados/" inteira pra "storage/" — rename() é
//   uma operação atômica no mesmo disco, então não existe um instante em
//   que os arquivos não estão em lugar nenhum.
//   Passo 2 (sempre, padrão ou customizado): qualquer arquivo antigo ainda
//   solto na RAIZ da pasta de dados (formato de antes desta rodada) é
//   movido (rename, nunca copia+apaga separado) pra dentro da subpasta por
//   tipo certa. Depois de rodar uma vez, grava um arquivo ".storage-
//   migrado" dentro da pasta final, e nunca mais repete o processo (mesmo
//   que a pessoa apague algum arquivo depois — isso não é reinterpretado
//   como "precisa migrar de novo").
function migrarParaStorageSeNecessario($abs, $usandoPadrao) {
  $marcador = $abs . '/.storage-migrado';
  if (file_exists($marcador)) return;

  $temConteudo = function ($pasta) {
    if (!is_dir($pasta)) return false;
    $itens = @scandir($pasta);
    return $itens && count(array_diff($itens, ['.', '..'])) > 0;
  };

  // Passo 1: pasta antiga "dados/" (só no caminho padrão) -> nova "storage/"
  if ($usandoPadrao) {
    $antigaDados = __DIR__ . '/dados';
    if (!$temConteudo($abs) && $temConteudo($antigaDados)) {
      if (is_dir($abs)) @rmdir($abs); // pasta nova vazia criada antes desta checagem — libera o rename
      @rename($antigaDados, $abs);
    }
  }

  if (!is_dir($abs)) return; // instalação nova, sem nada de nenhuma versão anterior pra migrar

  foreach (subpastasStorage() as $sub) {
    $subAbs = $abs . '/' . $sub;
    if (!is_dir($subAbs)) @mkdir($subAbs, 0777, true);
  }

  // Passo 2: arquivos/pastas soltos na raiz (formato de qualquer versão
  // anterior a esta rodada) -> subpasta por tipo. Cada linha só faz algo se
  // o item de origem realmente existir (instalação já migrada ou nova não
  // tem nada aqui pra mover).
  $mover = function ($de, $para) use ($abs) {
    $origem = $abs . '/' . $de;
    $destino = $abs . '/' . $para;
    if (file_exists($origem) && !file_exists($destino)) @rename($origem, $destino);
  };
  $mover('catalogo-unico.json', 'text/catalogo-unico.json');
  $mover('catalogo-simples.txt', 'text/catalogo-simples.txt');
  $mover('backup-completo.json', 'text/backup-completo.json');
  $mover('preferencias-usuario.json', 'app/preferencias-usuario.json');
  $mover('catalogo-completo.csv', 'raw/catalogo-completo.csv');
  $mover('itens', 'text/itens');
  $mover('recebidos', 'text/recebidos');

  @file_put_contents($marcador, 'Migrado automaticamente em ' . date('c') . " — reorganizado nas subpastas por tipo (" . implode('/', subpastasStorage()) . ").");
}

// Relida a cada chamada (arquivo pequeno) pra "configurar-pasta-dados" valer
// na hora, sem precisar reiniciar nada (PHP não tem processo persistente
// mesmo, cada requisição já é nova).
// [322ª] PASTA DE DADOS NA RAIZ DO APP — pedido verbatim: "Faça uma pesquisa sobre pastas intuitivas para se guardar arquivos
// como 'saved', 'storage'. Implemente o melhor método, mantendo a organização e simplicidade da estrutura de pastas e arquivos."
// Decisão (ver assets/pesquisas/servidor-carga-rapida-pastas-de-dados-exportar-objetos.md): UMA pasta "storage/" (o nome que você
// já tinha escolhido, o mesmo do Laravel; no Unreal o equivalente é "Saved/") — só que AO LADO do index.html, e não mais dentro de
// server/. Assim o que é programa (server/, js/, assets/) fica separado do que é seu (storage/), como no esquema que você mandou
// ("outputs/ … └── storage/"), e dá para copiar/zipar/fazer backup só dos dados. Dentro dela continuam as 5 pastas por tipo
// (3d, images, text, raw, app) e, nelas, uma pasta com o NOME do que guarda (text/mapas, images/fotos, 3d/importados…).
// Instalação antiga (server/storage/ com arquivos): na 1ª chamada a pasta inteira é RENOMEADA para ../storage (rename = atômico,
// nada é copiado nem perdido). Se as duas já tiverem arquivos, nada é mexido.
// receive.php copiado sozinho para outra pasta (ex.: htdocs/catalogo/ do XAMPP, sem index.html ao lado): storage/ fica ao lado dele.
function raizDoApp322() {
  $pai = dirname(__DIR__);
  if (basename(__DIR__) === 'server' && is_file($pai . '/index.html')) return $pai;
  if (is_file(__DIR__ . '/index.html')) return __DIR__;
  return null;
}
function pastaPadrao322() { $r = raizDoApp322(); return ($r !== null && $r !== __DIR__) ? ($r . '/storage') : (__DIR__ . '/storage'); }
function migrarDeServerStorage322($abs) {
  $antiga = __DIR__ . '/storage';
  if (realpath($antiga) && realpath($abs) && realpath($antiga) === realpath($abs)) return;
  $tem = function ($p) { if (!is_dir($p)) return false; $i = @scandir($p); return $i && count(array_diff($i, ['.', '..'])) > 0; };
  if (!$tem($antiga)) return;
  if (!$tem($abs)) { if (is_dir($abs)) @rmdir($abs); @rename($antiga, $abs); }
}
function pastaDadosAtual() {
  $cfg = carregarConfigJson();
  $pastaConfigurada = isset($cfg['pastaDados']) ? trim((string) $cfg['pastaDados']) : '';
  $usandoPadrao = ($pastaConfigurada === '');
  $pasta = $usandoPadrao ? pastaPadrao322() : $pastaConfigurada;
  $abs = (strpos($pasta, '/') === 0 || preg_match('/^[A-Za-z]:[\\\\\/]/', $pasta)) ? $pasta : (__DIR__ . '/' . $pasta);

  if ($usandoPadrao) migrarDeServerStorage322($abs);
  migrarParaStorageSeNecessario($abs, $usandoPadrao);

  if (!is_dir($abs)) mkdir($abs, 0777, true);
  foreach (subpastasStorage() as $sub) {
    $subAbs = $abs . '/' . $sub;
    if (!is_dir($subAbs)) mkdir($subAbs, 0777, true);
  }
  if (!is_file($abs . '/LEIA-ME.txt')) @file_put_contents($abs . '/LEIA-ME.txt', leiaMeStorage322());   // [322ª] o que vai em cada pasta
  // BUG CORRIGIDO (07/09/2026), pedido verbatim: "No nome da pasta do
  // servidor, as barras devem ficar todas para o mesmo lado, atualmente só
  // a pasta do servidor que é indicada com a barra '/'
  // ('C:\Users\PC\Desktop\projetos\catalogacao-itens\outputs\server/storage')."
  // -- CAUSA RAIZ: '__DIR__' no Windows devolve o caminho com barras
  // INVERTIDAS ('\', padrão do PHP nesse sistema), mas o '/storage'/'/'.
  // $pastaConfigurada acima são sempre concatenados com barra NORMAL ('/',
  // escrita explicitamente no código) -- misturando os dois estilos no
  // mesmo caminho final. Os `mkdir`/`is_dir` acima aceitam os dois estilos
  // igual no Windows (não muda nada tecnicamente), mas o VALOR TEXTO
  // devolvido (usado em 'status-armazenamento'/'listar-arquivos' pra
  // MOSTRAR pro usuário, e como valor pré-preenchido no botão "✏️ editar"
  // de settings.js) ficava com uma mistura visualmente inconsistente.
  // CORRIGIDO: normaliza TODAS as barras pra '/' só na hora de devolver
  // (nunca antes -- as operações de arquivo acima continuam com o valor
  // original de '$abs', sem risco de quebrar nada no Windows).
  return str_replace('\\', '/', $abs);
}

// ---------- Formatos extras (derivados do catálogo, além do .json sempre mantido) ----------
// "Formato simples" (.txt): cabeçalho com setor(es) + data, uma linha por item
// com os campos/ordem escolhidos — mesma lógica de js/utils.js
// Utils.itemsToSimpleTxt(), pra ficar IGUAL ao gerado direto no navegador (em
// "👁️ Ver lista" ou nos downloads de sessão/catálogo). $campos e
// $organizarPorSetor vêm no payload de "salvar-item" (ver autosave.js —
// Utils.getTxtConfig()); sem eles (chamada antiga, ou nenhuma configuração
// salva ainda), cai no padrão de sempre: patrimônio + tipo, sem agrupar.
function valorCampoItemTxt($it, $chave) {
  if ($chave === 'patrimonio') return !empty($it['patrimonio']) ? $it['patrimonio'] : '(sem número)';
  if ($chave === 'descricao') return $it['descricao'] ?? '';
  if ($chave === 'tipo') return $it['tipo'] ?? '';
  if ($chave === 'setor') return $it['setor'] ?? '';
  return '';
}

function txtSimplesFromItens($itens, $campos = null, $organizarPorSetor = false) {
  $camposAtivos = [];
  if (is_array($campos) && count($campos)) {
    foreach ($campos as $c) { if (!empty($c['ativo']) && !empty($c['key'])) $camposAtivos[] = $c['key']; }
  }
  if (!count($camposAtivos) && !(is_array($campos) && count($campos))) $camposAtivos = ['patrimonio', 'tipo']; // padrão de fábrica ([352ª] tudo desmarcado = sem as informações)

  $linhaDoItem = function ($it) use ($camposAtivos) {
    $partes = [];
    foreach ($camposAtivos as $chave) {
      $v = trim((string) valorCampoItemTxt($it, $chave));
      if ($v !== '') $partes[] = $v;
    }
    if (!count($camposAtivos)) return null;
    return count($partes) ? implode(' ', $partes) : '(sem informação)';
  };

  $setores = [];
  foreach ($itens as $it) { if (!empty($it['setor'])) $setores[$it['setor']] = true; }
  $setorTxt = empty($setores) ? '(vários / não informado)' : implode(', ', array_keys($setores));
  $linhas = [];
  $linhas[] = 'Setor: ' . $setorTxt;
  $linhas[] = 'Data: ' . date('d/m/Y H:i');
  $linhas[] = 'Total de itens: ' . count($itens);
  $linhas[] = '';

  if ($organizarPorSetor) {
    $grupos = [];
    foreach ($itens as $it) {
      $chave = trim((string) ($it['setor'] ?? ''));
      if ($chave === '') $chave = '(sem setor / local)';
      if (!isset($grupos[$chave])) $grupos[$chave] = [];
      $grupos[$chave][] = $it;
    }
    $chaves = array_keys($grupos);
    sort($chaves, SORT_NATURAL | SORT_FLAG_CASE);
    $primeiro = true;
    foreach ($chaves as $chave) {
      if (!$primeiro) $linhas[] = '';
      $primeiro = false;
      $linhas[] = "--- $chave ---";
      foreach ($grupos[$chave] as $it) { $l = $linhaDoItem($it); if ($l !== null) $linhas[] = $l; }
    }
  } else {
    foreach ($itens as $it) { $l = $linhaDoItem($it); if ($l !== null) $linhas[] = $l; }
  }

  return implode("\r\n", $linhas);
}

// "Formato completo" (.csv): mesmas colunas de Utils.itemsToCSV, separador ";",
// com BOM pra acentuação abrir certo no Excel.
function csvCompletoFromItens($itens) {
  $cols = ['patrimonio', 'descricao', 'tipo', 'setor', 'geoLat', 'geoLng', 'origemSessaoLabel', 'origemDispositivoInfo', 'capturaIpPublico', 'criadoEm', 'modificadoEm', 'ultimaConsultaEm'];
  $headers = ['Patrimônio', 'Descrição', 'Tipo', 'Setor', 'Latitude', 'Longitude', 'Cadastrado por', 'Aparelho (SO/navegador)', 'IP público (rede)', 'Inserido em', 'Modificado em', 'Última consulta'];
  $esc = function ($v) { return '"' . str_replace('"', '""', (string) ($v ?? '')) . '"'; };
  $linhas = [implode(';', array_map($esc, $headers))];
  foreach ($itens as $it) {
    $linhas[] = implode(';', array_map(function ($c) use ($it, $esc) { return $esc($it[$c] ?? ''); }, $cols));
  }
  return "\xEF\xBB\xBF" . implode("\r\n", $linhas);
}

// ---------- 1) Salvamento automático de um item ----------
if (($data['acao'] ?? '') === 'salvar-item') {
  $item = $data['item'] ?? null;
  $modo = $data['modoArquivo'] ?? 'unico'; // individual | unico | ambos
  $formatoExtra = $data['formatoExtra'] ?? 'nenhum'; // nenhum | txt-simples | csv-completo | ambos-formatos
  $txtCampos = $data['txtCampos'] ?? null; // [{key, ativo}, ...] — ver Utils.getTxtConfig() no navegador
  $txtOrganizarPorSetor = !empty($data['txtOrganizarPorSetor']);
  if (!$item || empty($item['id'])) { http_response_code(400); echo json_encode(['erro' => 'item ausente ou sem id']); exit; }
  // [323ª] item vindo de OUTRO aparelho (celular/PC que só envia): vai para a pasta dele, separado — sem entrar no catálogo do PC (a mesclagem
  // é feita depois, no PC, por Configurações › Servidor e rede › 📱 Aparelhos). Ver aparelho323()/pastaAparelho323() mais abaixo.
  $apI = aparelho323($data);
  if ($apI) {
    $arqI = pastaAparelho323($apI) . '/itens/' . (slugify($item['patrimonio'] ?? '') !== 'sem_id' ? slug322($item['patrimonio'] ?? '', 40) . '__' : '') . slug322($item['id'], 50) . '.json';
    gravar322($arqI, json_encode($item, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    echo json_encode(['ok' => true, 'acao' => 'salvar-item', 'aparelho' => $apI['nome'], 'arquivoIndividual' => basename($arqI), 'caminhos' => [realpath($arqI) ?: $arqI]], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
  }

  // "caminhos" reúne o caminho REAL no servidor de cada arquivo tocado nesta
  // chamada — é isso que o app mostra na mensagem "salvo em ..." (o
  // navegador nunca sabe esse caminho sozinho; só o servidor sabe onde está
  // gravando no disco dele).
  $resultado = ['ok' => true, 'acao' => 'salvar-item', 'modoArquivo' => $modo, 'caminhos' => []];
  $pastaDados = pastaDadosAtual(); // NOVO (03/09/2026)

  if ($modo === 'individual' || $modo === 'ambos') {
    $itensDir = $pastaDados . '/text/itens'; // NOVO (07/09/2026): dentro de storage/text/
    if (!is_dir($itensDir)) mkdir($itensDir, 0777, true);
    // O nome do arquivo usa o ID ÚNICO do item (não só o patrimônio!) — assim,
    // se dois aparelhos catalogarem o MESMO número de patrimônio (ao mesmo
    // tempo ou não), cada catálogo vira um arquivo próprio, e nenhum some por
    // cima do outro.
    $baseSlug = slugify($item['patrimonio'] ?? '');
    $nome = ($baseSlug !== 'sem_id' ? $baseSlug . '__' : '') . slugify($item['id']);
    $path = $itensDir . '/' . $nome . '.json';
    file_put_contents($path, json_encode($item, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    $resultado['arquivoIndividual'] = basename($path);
    $resultado['caminhos'][] = realpath($path) ?: $path;
  }

  // catalogo-unico.json é SEMPRE mantido (independente do modo de arquivo
  // escolhido no app) — além de ser o arquivo combinado legível, ele é o
  // índice central usado pela sincronização entre aparelhos ("listar" abaixo).
  // O bloqueio (flock) garante que vários PCs/celulares gravando ao mesmo
  // tempo não corrompam o arquivo nem se pisem: cada gravação espera a
  // anterior liberar o arquivo. A comparação é sempre pelo ID único do item —
  // nunca pelo patrimônio — então dois catálogos do mesmo patrimônio nunca
  // se fundem em um só; ambos permanecem na lista.
  $catalogoPath = $pastaDados . '/text/catalogo-unico.json'; // NOVO (07/09/2026): dentro de storage/text/
  $fp = fopen($catalogoPath, 'c+');
  if ($fp) {
    flock($fp, LOCK_EX);
    $existingRaw = stream_get_contents($fp);
    $catalogo = $existingRaw ? json_decode($existingRaw, true) : null;
    if (!is_array($catalogo) || !isset($catalogo['itens'])) $catalogo = ['itens' => []];
    $found = false;
    foreach ($catalogo['itens'] as &$it2) {
      if (($it2['id'] ?? null) === $item['id']) { $it2 = $item; $found = true; break; }
    }
    unset($it2);
    if (!$found) $catalogo['itens'][] = $item; // patrimônio repetido = catálogo próprio, mantém os dois
    $catalogo['atualizadoEm'] = date('c');
    ftruncate($fp, 0);
    rewind($fp);
    fwrite($fp, json_encode($catalogo, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
    fflush($fp);
    flock($fp, LOCK_UN);
    fclose($fp);
    $resultado['totalNoCatalogoUnico'] = count($catalogo['itens']);
    $resultado['caminhos'][] = realpath($catalogoPath) ?: $catalogoPath;

    // Formatos extras (opcionais) — regenerados por INTEIRO a partir do
    // catálogo atualizado, então sempre refletem todos os itens já salvos
    // (não só o item desta chamada).
    if ($formatoExtra === 'txt-simples' || $formatoExtra === 'ambos-formatos') {
      $txtPath = $pastaDados . '/text/catalogo-simples.txt'; // NOVO (07/09/2026): dentro de storage/text/
      file_put_contents($txtPath, txtSimplesFromItens($catalogo['itens'], $txtCampos, $txtOrganizarPorSetor));
      $resultado['caminhos'][] = realpath($txtPath) ?: $txtPath;
    }
    if ($formatoExtra === 'csv-completo' || $formatoExtra === 'ambos-formatos') {
      $csvPath = $pastaDados . '/raw/catalogo-completo.csv'; // NOVO (07/09/2026): dentro de storage/raw/
      file_put_contents($csvPath, csvCompletoFromItens($catalogo['itens']));
      $resultado['caminhos'][] = realpath($csvPath) ?: $csvPath;
    }
  }

  echo json_encode($resultado);
  exit;
}

// ---------- 2) Sincronização: listar itens para outros aparelhos puxarem ----------
if (($data['acao'] ?? '') === 'listar') {
  $catalogoPath = pastaDadosAtual() . '/text/catalogo-unico.json'; // NOVO (07/09/2026): dentro de storage/text/
  $itens = [];
  if (file_exists($catalogoPath)) {
    $fp = fopen($catalogoPath, 'r');
    if ($fp) {
      flock($fp, LOCK_SH);
      $raw = stream_get_contents($fp);
      flock($fp, LOCK_UN);
      fclose($fp);
      $catalogo = json_decode($raw, true);
      if (is_array($catalogo) && isset($catalogo['itens'])) $itens = $catalogo['itens'];
    }
  }
  $desde = $data['desde'] ?? null;
  if ($desde) {
    $itens = array_values(array_filter($itens, function ($it) use ($desde) {
      return (($it['modificadoEm'] ?? '') >= $desde) || (($it['criadoEm'] ?? '') >= $desde);
    }));
  }
  echo json_encode(['ok' => true, 'itens' => $itens, 'servidorEm' => date('c')]);
  exit;
}

// ---------- 3) NOVO (03/09/2026): preferências do usuário, em arquivo
// SEPARADO — mesma ação/mesmo formato de receive.js (ver comentário grande
// lá), adicionada aqui pra receive.php oferecer a MESMA API. ----------
if (($data['acao'] ?? '') === 'salvar-preferencias') {
  $preferencias = $data['preferencias'] ?? null;
  if (!is_array($preferencias)) { http_response_code(400); echo json_encode(['erro' => 'preferencias ausente ou inválida']); exit; }
  $p = pastaDadosAtual() . '/app/preferencias-usuario.json'; // NOVO (07/09/2026): dentro de storage/app/
  file_put_contents($p, json_encode(['preferencias' => $preferencias, 'atualizadoEm' => date('c')], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
  echo json_encode(['ok' => true, 'acao' => 'salvar-preferencias', 'caminho' => realpath($p) ?: $p]);
  exit;
}
if (($data['acao'] ?? '') === 'carregar-preferencias') {
  $p = pastaDadosAtual() . '/app/preferencias-usuario.json';
  if (!file_exists($p)) { echo json_encode(['ok' => true, 'preferencias' => null, 'atualizadoEm' => null]); exit; }
  $dado = json_decode(file_get_contents($p), true);
  echo json_encode(['ok' => true, 'preferencias' => $dado['preferencias'] ?? null, 'atualizadoEm' => $dado['atualizadoEm'] ?? null]);
  exit;
}

// ---------- 4) NOVO (03/09/2026): backup completo recuperável — mesma ação/
// mesmo formato de receive.js (espelha DB.exportAll() inteiro). ----------
if (($data['acao'] ?? '') === 'salvar-backup-completo') {
  $p = pastaDadosAtual() . '/text/backup-completo.json'; // NOVO (07/09/2026): dentro de storage/text/
  // [322ª] CORRIGIDO: o PHP, ao decodificar o JSON em array e codificar de novo, transforma todo objeto vazio {} em lista vazia []
  // (ex.: "layers": {} virava "layers": []) — o backup restaurado vinha diferente do original. O app agora manda o backup já em
  // texto ("backupJson") e o servidor grava o texto como veio. O formato antigo ("backup" como objeto) continua aceito.
  if (isset($data['backupJson']) && is_string($data['backupJson']) && $data['backupJson'] !== '' && $data['backupJson'][0] === '{') {
    if (is_file($p)) { $dirB = dirname($p) . '/backups'; if (!is_dir($dirB)) @mkdir($dirB, 0777, true); @copy($p, $dirB . '/backup-completo_' . date('Y-m-d_H-i-s') . '.json');
      $velhos = glob($dirB . '/backup-completo_*.json') ?: []; sort($velhos); while (count($velhos) > 5) @unlink(array_shift($velhos)); }   // [322ª] guarda só os 5 últimos
    gravar322($p, $data['backupJson']);
    echo json_encode(['ok' => true, 'acao' => 'salvar-backup-completo', 'caminho' => realpath($p) ?: $p]);
    exit;
  }
  $backup = $data['backup'] ?? null;
  if (!is_array($backup)) { http_response_code(400); echo json_encode(['erro' => 'backup ausente ou inválido']); exit; }
  file_put_contents($p, json_encode($backup, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
  echo json_encode(['ok' => true, 'acao' => 'salvar-backup-completo', 'caminho' => realpath($p) ?: $p, 'totalItens' => isset($backup['items']) && is_array($backup['items']) ? count($backup['items']) : null]);
  exit;
}
if (($data['acao'] ?? '') === 'carregar-backup-completo') {
  $p = pastaDadosAtual() . '/text/backup-completo.json';
  if (!file_exists($p)) { echo json_encode(['ok' => true, 'backup' => null]); exit; }
  $backup = json_decode(file_get_contents($p), true);
  echo json_encode(['ok' => true, 'backup' => $backup]);
  exit;
}

// ---------- 5) NOVO (03/09/2026): status/configuração da pasta de dados —
// pedido verbatim: "deve ser possível configurar. Por padrão é em uma pasta
// dentro do app [...] Isto deve ficar claro visualmente." ----------
if (($data['acao'] ?? '') === 'status-armazenamento') {
  echo json_encode(['ok' => true, 'pastaDadosAtual' => pastaDadosAtual(), 'pastaDadosPadrao' => str_replace('\\', '/', pastaPadrao322()), 'subpastas' => subpastasStorage()]);
  exit;
}

// NOVO (07/09/2026), pedido verbatim: "a estrutura de pastas deve ser
// mostrada (com ícones de pastas e clicável e interagível)". Devolve uma
// ÁRVORE (pastas com filhos, arquivos com tamanho) da pasta de dados atual
// pra Configurações desenhar com ícones de pasta/arquivo, expansível. Corta
// em profundidade 4 (storage/text/itens/arquivo.json já usa as 4) e num
// total de 500 nós (arquivos+pastas somados) — evita payload gigante em
// instalações com milhares de itens; o resto vira uma linha "…" avisando.
function listarArvore($pasta, $profundidadeRestante, &$contador, $limite) {
  $filhos = [];
  if ($profundidadeRestante <= 0 || !is_dir($pasta)) return $filhos;
  $itens = @scandir($pasta) ?: [];
  natsort($itens);
  foreach ($itens as $nome) {
    if ($nome === '.' || $nome === '..' || substr($nome, 0, 1) === '.') continue; // esconde .storage-migrado etc.
    if ($contador >= $limite) { $filhos[] = ['nome' => "… (mais de {$limite} itens, lista cortada aqui)", 'tipo' => 'info']; break; }
    $caminho = $pasta . '/' . $nome;
    $contador++;
    if (is_dir($caminho)) {
      $filhos[] = ['nome' => $nome, 'tipo' => 'pasta', 'filhos' => listarArvore($caminho, $profundidadeRestante - 1, $contador, $limite)];
    } else {
      $filhos[] = ['nome' => $nome, 'tipo' => 'arquivo', 'tamanho' => @filesize($caminho) ?: 0];
    }
  }
  return $filhos;
}
if (($data['acao'] ?? '') === 'listar-arquivos') {
  $pastaDados = pastaDadosAtual();
  $contador = 0;
  $arvore = ['nome' => basename($pastaDados), 'tipo' => 'pasta', 'filhos' => listarArvore($pastaDados, 4, $contador, 500)];
  echo json_encode(['ok' => true, 'arvore' => $arvore, 'pastaDadosAtual' => $pastaDados]);
  exit;
}
if (($data['acao'] ?? '') === 'configurar-pasta-dados') {
  $pastaNova = trim((string) ($data['pastaDados'] ?? ''));
  $cfg = carregarConfigJson();
  if ($pastaNova !== '') $cfg['pastaDados'] = $pastaNova; else unset($cfg['pastaDados']);
  salvarConfigJson($cfg);
  echo json_encode(['ok' => true, 'acao' => 'configurar-pasta-dados', 'pastaDadosAtual' => pastaDadosAtual()]);
  exit;
}

// NOVO (07/09/2026), pedido verbatim: "poder carregar modelos 3D externos
// [...] Quando rodando em um servidor, deve ser guardado em 'storage/3d/'."
// — usado por js/objimport.js (import de .obj): 'salvar-arquivo-3d' grava o
// arquivo de VERDADE em disco (além da cópia em memória RAM, que some se a
// página recarregar — comportamento antigo, mantido); 'listarObjs' lê tudo
// que já foi salvo ali, no MESMO formato `{nome, conteudo}` que
// `ObjImport.tryLoadFromServer` já esperava desde a rodada 51 (a ação em si
// nunca tinha sido implementada no servidor até agora). Nome sanitizado
// (sem barra/".."), sempre dentro de `storage/3d/` — nunca escreve fora dali.
function sanitizarNomeArquivo3D($nome) {
  $base = basename((string) $nome);
  $base = preg_replace('/[^A-Za-z0-9._-]/', '_', $base);
  if (substr($base, -4) !== '.obj') $base .= '.obj';
  return ($base === '.obj') ? ('modelo_' . time() . '.obj') : $base;
}
if (($data['acao'] ?? '') === 'salvar-arquivo-3d') {
  $pasta3d = pastaDadosAtual() . '/3d';
  if (!is_dir($pasta3d)) mkdir($pasta3d, 0777, true);
  $nome = sanitizarNomeArquivo3D($data['nomeArquivo'] ?? '');
  file_put_contents($pasta3d . '/' . $nome, (string) ($data['conteudo'] ?? ''));
  echo json_encode(['ok' => true, 'acao' => 'salvar-arquivo-3d', 'nomeArquivo' => $nome]);
  exit;
}
if (($data['acao'] ?? '') === 'listarObjs') {
  $pasta3d = pastaDadosAtual() . '/3d';
  $arquivos = [];
  if (is_dir($pasta3d)) {
    foreach ((@scandir($pasta3d) ?: []) as $nome) {
      if (strtolower(substr($nome, -4)) !== '.obj') continue;
      $conteudo = @file_get_contents($pasta3d . '/' . $nome);
      if ($conteudo !== false) $arquivos[] = ['nome' => $nome, 'conteudo' => $conteudo];
    }
  }
  echo json_encode(['ok' => true, 'arquivos' => $arquivos]);
  exit;
}

// =====================================================================================================================
// [322ª] SERVIDOR "PRONTO PARA USAR" — pedidos verbatim: "Faça uma verificação em todos os recursos do app que ficam limitados ao
// 'file:///' para que funcionem corretamente e de forma simples quando estiverem rodando por um servidor. Por exemplo, quando
// estiver rodando por um servidor, os arquivos devem ser guardados (além do IndexedDB opcionalmente) em uma pasta do app." e
// "Ações padrão devem ser executadas para não sobrecarregar o servidor nem entupir de arquivos duplicados."
// Ações novas (as mesmas no receive.js):
//   info-servidor       — endereços desta máquina na rede local, porta, pasta de dados, limites do PHP (tela Servidor e rede).
//   salvar-mapa         — 1 arquivo por mapa: storage/text/mapas/<nome>__<id>.json (sobrescreve; não grava se nada mudou).
//   salvar-foto         — foto do ambiente: storage/images/fotos/<mapa>__<id>/<foto>.jpg + <foto>.json (só se mudou).
//   arquivar            — mapa/foto apagado no app vai para storage/lixeira/ (nunca apagado de vez pelo servidor).
//   restauracao-pastas  — junta os mapas e as fotos das pastas num backup que o app importa.
//   instalar-objeto     — objeto importado (.obj/.mtl) gravado direto em assets/modelos/js/ (o .bat do file:/// não é preciso).
//   excluir-objeto      — o contrário (só para objetos importados; os originais ficam em storage/3d/importados/).
//   salvar-arquivo      — arquivo avulso (ex.: objeto exportado) numa pasta de storage/, sem duplicar o mesmo conteúdo.
// Contra duplicados/sobrecarga: o app só manda o que mudou (hash), e o servidor confere de novo pelo índice
// storage/app/indice-servidor.json (com trava de arquivo, para vários aparelhos ao mesmo tempo); limites de tamanho por pedido.
// =====================================================================================================================
function leiaMeStorage322() {
  return "PASTA DE DADOS DO APP (storage/) — gravada pelo servidor local (server/receive.php ou receive.js)\r\n"
    . "======================================================================================\r\n"
    . "Tudo o que é SEU fica aqui; o resto da pasta do app é o programa. Para guardar/levar seus dados, copie só esta pasta.\r\n\r\n"
    . "  app/                 preferências do app (preferencias-usuario.json) e o índice do servidor\r\n"
    . "  text/mapas/          um arquivo .json por mapa (arraste no app para importar)\r\n"
    . "  text/itens/          um arquivo por patrimônio (quando ligado em Configurações)\r\n"
    . "  text/                catalogo-unico.json, backup-completo.json, recebidos/\r\n"
    . "  images/fotos/        fotos dos ambientes, uma pasta por mapa (a foto .jpg/.png + os dados .json)\r\n"
    . "  3d/importados/       os .obj/.mtl originais dos objetos importados (o objeto instalado fica em assets/modelos/js/)\r\n"
    . "  3d/exportados/       objetos exportados do app (.glb, .obj, .stl, .json…)\r\n"
    . "  raw/                 planilhas (.csv)\r\n"
    . "  aparelhos/           [323ª] o que cada celular/outro PC enviou — uma pasta por aparelho (itens/ = patrimônios, mapas/, fotos/, aparelho.json)\r\n"
    . "  lixeira/             mapas e fotos apagados no app (o servidor nunca apaga de vez — apague você, se quiser)\r\n";
}
function slug322($s, $max = 60) {
  $s = (string) $s;
  if (function_exists('iconv')) { $t = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s); if ($t !== false) $s = $t; }
  $s = strtolower(preg_replace('/[^A-Za-z0-9]+/', '-', $s));
  $s = trim($s, '-');
  return substr($s !== '' ? $s : 'sem-nome', 0, $max);
}
function gravar322($p, $conteudo) {
  $dir = dirname($p); if (!is_dir($dir)) @mkdir($dir, 0777, true);
  $tmp = $p . '.tmp-' . getmypid();
  if (@file_put_contents($tmp, $conteudo) === false) return false;
  if (!@rename($tmp, $p)) { @unlink($p); if (!@rename($tmp, $p)) { @unlink($tmp); return false; } }
  return true;
}
/** Lê/altera o índice com trava (vários celulares/PCs gravando ao mesmo tempo). $fn recebe o índice por referência. */
function comIndice322($fn) {
  $p = pastaDadosAtual() . '/app/indice-servidor.json';
  if (!is_dir(dirname($p))) @mkdir(dirname($p), 0777, true);
  $h = @fopen($p, 'c+'); if (!$h) { $idx = []; return $fn($idx); }
  @flock($h, LOCK_EX);
  $txt = stream_get_contents($h); $idx = json_decode($txt ?: '{}', true); if (!is_array($idx)) $idx = [];
  foreach (['mapas', 'fotos', 'arquivos', 'itens'] as $k) if (!isset($idx[$k]) || !is_array($idx[$k])) $idx[$k] = [];
  $r = $fn($idx);
  ftruncate($h, 0); rewind($h); fwrite($h, json_encode($idx, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_FORCE_OBJECT));   // objeto sempre ({}), também lido pelo receive.js
  fflush($h); @flock($h, LOCK_UN); fclose($h);
  return $r;
}
function ipsDaRede322() {
  $ips = [];
  $nomes = @gethostbynamel(gethostname()) ?: [];
  foreach ($nomes as $ip) if (strpos($ip, '127.') !== 0) $ips[] = $ip;
  $sa = $_SERVER['SERVER_ADDR'] ?? '';
  if ($sa && strpos($sa, '127.') !== 0 && $sa !== '::1' && filter_var($sa, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) array_unshift($ips, $sa);
  $privado = function ($ip) { return preg_match('/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/', $ip); };
  $ips = array_values(array_unique($ips));
  usort($ips, function ($a, $b) use ($privado) { return $privado($b) <=> $privado($a); });
  return $ips;
}
function bytesIni322($v) { $v = trim((string) $v); if ($v === '') return 0; $n = (float) $v; $u = strtolower(substr($v, -1)); if ($u === 'g') $n *= 1073741824; elseif ($u === 'm') $n *= 1048576; elseif ($u === 'k') $n *= 1024; return (int) $n; }
function caminhoRel322($abs) { $raiz = raizDoApp322(); $a = str_replace('\\', '/', $abs); if ($raiz) { $r = str_replace('\\', '/', $raiz) . '/'; if (strpos($a, $r) === 0) return substr($a, strlen($r)); } return $a; }
function arquivar322($origem, $tipo) {
  if (!is_file($origem)) return null;
  $dest = pastaDadosAtual() . '/lixeira/' . $tipo . '/' . date('Y-m-d_H-i-s') . '__' . basename($origem);
  if (!is_dir(dirname($dest))) @mkdir(dirname($dest), 0777, true);
  return @rename($origem, $dest) ? $dest : null;
}
// [323ª] "Sobre usar celulares e PCs para se conectarem ao servidor, deve ser possível enviar os arquivos gerados nos aparelhos para o
// servidor, não se conectar e usar a câmera. É só para enviar os arquivos. No caso dos patrimônios deve ser possível guardar todos os
// arquivos enviados separadamente por ID de aparelho. A mesclagem pode ser feita posteriormente. A questão é poder enviar os arquivos para o
// servidor numa rede local para servir de ponto central de guardar arquivos."
// Cada aparelho (celular/outro PC) manda {aparelho: {id, nome}} junto: os arquivos dele vão para storage/aparelhos/<nome>__<id>/ —
// itens/ (patrimônios, um .json por item), mapas/, fotos/ — e aparelho.json (nome, último envio, contagens). Nada se mistura: a mesclagem
// é feita depois, no PC, por "Configurações › Servidor e rede › 📱 Aparelhos › Mesclar".
function aparelho323($data) {
  $a = $data['aparelho'] ?? null; if (!is_array($a)) return null;
  $id = (string) ($a['id'] ?? ''); if (!preg_match('/^[A-Za-z0-9_-]{4,64}$/', $id)) return null;
  return ['id' => $id, 'nome' => mb_substr((string) ($a['nome'] ?? 'aparelho'), 0, 60)];
}
function pastaAparelho323($ap) {
  $base = pastaDadosAtual() . '/aparelhos'; $alvo = $base . '/' . slug322($ap['nome'], 40) . '__' . slug322($ap['id'], 40);
  if (!is_dir($alvo)) { foreach (glob($base . '/*__' . slug322($ap['id'], 40), GLOB_ONLYDIR) ?: [] as $d) { @rename($d, $alvo); break; } }   // aparelho renomeado: a pasta acompanha
  if (!is_dir($alvo)) @mkdir($alvo, 0777, true);
  $info = $alvo . '/aparelho.json'; $j = is_file($info) ? (json_decode(@file_get_contents($info), true) ?: []) : [];
  $j = array_merge($j, ['id' => $ap['id'], 'nome' => $ap['nome'], 'ultimoEnvio' => date('c'), 'ip' => $_SERVER['REMOTE_ADDR'] ?? '', 'navegador' => substr($_SERVER['HTTP_USER_AGENT'] ?? '', 0, 200)]);
  if (empty($j['primeiroEnvio'])) $j['primeiroEnvio'] = date('c');
  gravar322($info, json_encode($j, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
  return $alvo;
}
$acao322 = $data['acao'] ?? '';
$AP323 = aparelho323($data);
$LIMITE_MAPA = 200 * 1048576; $LIMITE_FOTO = 40 * 1048576;

/* [352ª] "📌 Definir padrões" (Configurações do app/2D/3D): grava js/padroes-app.js do app — só do próprio PC (localhost) */
if ($acao322 === 'salvar-padroes') {
  $ip = $_SERVER['REMOTE_ADDR'] ?? ''; $txt = (string) ($data['texto'] ?? ''); $raiz = raizDoApp322();
  if (!in_array($ip, ['127.0.0.1', '::1'], true) && strpos($ip, '::ffff:127.') !== 0) { http_response_code(403); echo json_encode(['ok' => false, 'erro' => 'só pelo próprio PC do servidor (localhost)']); exit; }
  if ($raiz === null || strlen($txt) > 4000000 || strpos($txt, '/* js/padroes-app.js') !== 0 || strpos($txt, 'window.PADROES_APP_ARQUIVO = ') === false || preg_match('#</?script#i', $txt)) { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'conteúdo inválido']); exit; }
  if (!gravar322($raiz . '/js/padroes-app.js', $txt)) { http_response_code(500); echo json_encode(['ok' => false, 'erro' => 'não consegui gravar js/padroes-app.js']); exit; }
  echo json_encode(['ok' => true, 'acao' => 'salvar-padroes', 'caminho' => 'js/padroes-app.js'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
/* [363ª] "📌 Definir padrões" em arquivos separados (js/padroes/*.js: config do app, 2D, 3D, Planta baixa, Ver em 3D) — só do próprio PC */
if ($acao322 === 'salvar-padroes363') {
  $ip = $_SERVER['REMOTE_ADDR'] ?? ''; $txt = (string) ($data['texto'] ?? ''); $arq = (string) ($data['arquivo'] ?? ''); $raiz = raizDoApp322();
  $OK363 = ['padroes-config-app.js', 'padroes-config-2d.js', 'padroes-config-3d.js', 'padroes-planta-baixa.js', 'padroes-ver-em-3d.js'];
  if (!in_array($ip, ['127.0.0.1', '::1'], true) && strpos($ip, '::ffff:127.') !== 0) { http_response_code(403); echo json_encode(['ok' => false, 'erro' => 'só pelo próprio PC do servidor (localhost)']); exit; }
  if ($raiz === null || !in_array($arq, $OK363, true) || strlen($txt) > 4000000 || strpos($txt, '/* js/padroes/' . $arq) !== 0 || strpos($txt, 'window.PADROES_ARQ363') === false || preg_match('#</?script#i', $txt)) { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'conteúdo inválido']); exit; }
  if (!is_dir($raiz . '/js/padroes')) @mkdir($raiz . '/js/padroes', 0775, true);
  if (!gravar322($raiz . '/js/padroes/' . $arq, $txt)) { http_response_code(500); echo json_encode(['ok' => false, 'erro' => 'não consegui gravar js/padroes/' . $arq]); exit; }
  echo json_encode(['ok' => true, 'acao' => 'salvar-padroes363', 'caminho' => 'js/padroes/' . $arq], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
if ($acao322 === 'info-servidor') {
  $uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
  $base = rtrim(str_replace('\\', '/', dirname(dirname($uri))), '/') . '/';
  if (raizDoApp322() === __DIR__) $base = rtrim(str_replace('\\', '/', dirname($uri)), '/') . '/';
  $pd = pastaDadosAtual();
  $antiga = __DIR__ . '/storage';
  echo json_encode(['ok' => true, 'acao' => 'info-servidor', 'servidor' => 'php', 'versao' => PHP_VERSION, 'sapi' => php_sapi_name(),
    'host' => $_SERVER['HTTP_HOST'] ?? '', 'porta' => (int) ($_SERVER['SERVER_PORT'] ?? 0), 'base' => $base, 'ips' => ipsDaRede322(),
    'nomeMaquina' => gethostname(), 'pastaDados' => $pd, 'pastaDadosRel' => caminhoRel322($pd), 'gravavel' => is_writable($pd),
    'raizApp' => raizDoApp322() ? str_replace('\\', '/', raizDoApp322()) : null, 'podeInstalarObjetos' => raizDoApp322() !== null && is_writable(raizDoApp322() . '/assets/modelos/js'),
    'cargaRapida' => is_file((raizDoApp322() ?: __DIR__) . '/index.php'), 'avisoPastaAntiga' => (is_dir($antiga) && realpath($antiga) !== realpath($pd) && count(array_diff(@scandir($antiga) ?: [], ['.', '..']))) ? 'server/storage/ ainda tem arquivos (a pasta nova também tinha) — junte as duas à mão' : null,
    'limites' => ['post_max_size' => ini_get('post_max_size'), 'upload_max_filesize' => ini_get('upload_max_filesize'), 'memory_limit' => ini_get('memory_limit'), 'postBytes' => bytesIni322(ini_get('post_max_size'))]],
    JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

/* [348ª] "Ao rodar por um servidor, os mapas que estão guardados no IndexedDB acabam não aparecendo. Eles devem aparecer com uma flag de onde
   vieram [...]" + "Especificamente quando o app estiver rodando em um servidor, deve ser possível guardar diretamente na pasta da extensão". */
if ($acao322 === 'listar-mapas') {
  $pasta = pastaDadosAtual() . '/text/mapas'; $lista = [];
  $idx = []; $r = comIndice322(function (&$i) use (&$idx) { $idx = $i['mapas'] ?? []; return []; });
  $porArq = []; foreach ($idx as $id => $e) { if (is_array($e) && !empty($e['arquivo']) && strpos((string) $id, 'ap:') !== 0) $porArq[$e['arquivo']] = ['id' => $id, 'nome' => $e['nome'] ?? '']; }
  foreach ((@scandir($pasta) ?: []) as $f) {
    if (!preg_match('/\.json$/i', $f)) continue; $c = $pasta . '/' . $f;
    $e = $porArq[$f] ?? null; $partes = explode('__', preg_replace('/\.json$/i', '', $f), 2);
    $lista[] = ['arquivo' => $f, 'id' => $e ? $e['id'] : ($partes[1] ?? ''), 'nome' => $e ? $e['nome'] : $partes[0], 'bytes' => filesize($c), 'em' => date('c', filemtime($c))];
  }
  echo json_encode(['ok' => true, 'acao' => 'listar-mapas', 'mapas' => $lista], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
if ($acao322 === 'ler-mapa') {
  $f = basename((string) ($data['arquivo'] ?? '')); $c = pastaDadosAtual() . '/text/mapas/' . $f;
  if ($f === '' || !preg_match('/\.json$/i', $f) || !is_file($c)) { http_response_code(404); echo json_encode(['ok' => false, 'erro' => 'mapa não encontrado']); exit; }
  echo json_encode(['ok' => true, 'acao' => 'ler-mapa', 'texto' => file_get_contents($c)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
if ($acao322 === 'gravar-extensao') {
  $id = (string) ($data['id'] ?? ''); $texto = $data['texto'] ?? null; $raiz = raizDoApp322();
  if (!in_array($id, ['if-navegavel', 'if-extremo', 'if-completo'], true) || !is_string($texto) || $texto === '' || !$raiz) { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'pedido inválido']); exit; }
  $alvos = [$raiz . '/extensoes/extensao-znuny/mapas/' . $id . '.js']; if ($id === 'if-navegavel' && is_dir($raiz . '/extensoes/extensao-requisitar-servicos/mapas')) $alvos[] = $raiz . '/extensoes/extensao-requisitar-servicos/mapas/if-navegavel.js';
  $feitos = []; foreach ($alvos as $a) { if (!is_dir(dirname($a)) || file_put_contents($a, $texto) === false) { http_response_code(500); echo json_encode(['ok' => false, 'erro' => 'não consegui gravar ' . caminhoRel322($a), 'feitos' => $feitos]); exit; } $feitos[] = caminhoRel322($a); }
  echo json_encode(['ok' => true, 'acao' => 'gravar-extensao', 'arquivos' => $feitos], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
/* [349ª] "deve ser possível refazê-la clicando em um botão em algum lugar do app que gere as extensões ou mapas para elas" — o 🧩 Construtor de
 * extensões grava um arquivo gerado dentro de uma das extensões. Só as duas pastas de extensão e só estes arquivos: mapas/<nome>.js e
 * config-assistente.js (nada de subir pastas, nada fora disso). */
if ($acao322 === 'gravar-arquivo-extensao') {
  $ext = (string) ($data['extensao'] ?? ''); $cam = (string) ($data['caminho'] ?? ''); $texto = $data['texto'] ?? null; $raiz = raizDoApp322();
  if (!in_array($ext, ['extensao-znuny', 'extensao-requisitar-servicos'], true) || !preg_match('/^(mapas\/[a-z0-9][a-z0-9-]{0,59}\.js|config-assistente\.js)$/', $cam) || !is_string($texto) || $texto === '' || !$raiz) { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'pedido inválido']); exit; }
  $alvo = $raiz . '/extensoes/' . $ext . '/' . $cam;
  if (!is_dir(dirname($alvo)) || file_put_contents($alvo, $texto) === false) { http_response_code(500); echo json_encode(['ok' => false, 'erro' => 'não consegui gravar ' . caminhoRel322($alvo)]); exit; }
  echo json_encode(['ok' => true, 'acao' => 'gravar-arquivo-extensao', 'arquivo' => caminhoRel322($alvo), 'bytes' => strlen($texto)], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
if ($acao322 === 'salvar-mapa') {
  $id = (string) ($data['id'] ?? ''); $nome = (string) ($data['nome'] ?? ''); $hash = (string) ($data['hash'] ?? ''); $json = $data['mapaJson'] ?? null;
  if ($id === '' || !is_string($json) || $json === '' || $json[0] !== '{') { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'mapa inválido']); exit; }
  if (strlen($json) > $LIMITE_MAPA) { http_response_code(413); echo json_encode(['ok' => false, 'erro' => 'mapa grande demais para gravar (' . round(strlen($json) / 1048576) . ' MB)']); exit; }
  $pasta = $AP323 ? pastaAparelho323($AP323) . '/mapas' : pastaDadosAtual() . '/text/mapas';   // [323ª] mapas de um aparelho: na pasta dele
  $arq = slug322($nome, 50) . '__' . slug322($id, 40) . '.json'; $chave = $AP323 ? 'ap:' . $AP323['id'] . ':' . $id : $id;
  $r = comIndice322(function (&$idx) use ($chave, $hash, $pasta, $arq, $json, $nome) {
    $id = $chave; $ant = $idx['mapas'][$id] ?? null;
    if ($ant && $hash !== '' && ($ant['hash'] ?? '') === $hash && ($ant['arquivo'] ?? '') === $arq && is_file($pasta . '/' . $arq)) return ['gravado' => false, 'motivo' => 'sem mudanças'];
    $conteudo = '{"app":"catalogacao-itens","tipoArquivo":"mapa","salvoEm":' . json_encode(date('c')) . ',"maps":[' . $json . ']}';
    if (!gravar322($pasta . '/' . $arq, $conteudo)) return ['erro' => 'não consegui gravar em ' . $pasta];
    if ($ant && !empty($ant['arquivo']) && $ant['arquivo'] !== $arq && is_file($pasta . '/' . $ant['arquivo'])) @unlink($pasta . '/' . $ant['arquivo']);   // mapa renomeado: tira o arquivo do nome antigo
    $idx['mapas'][$id] = ['hash' => $hash, 'arquivo' => $arq, 'pasta' => $pasta, 'nome' => $nome, 'em' => date('c'), 'bytes' => strlen($conteudo)];
    return ['gravado' => true, 'arquivo' => caminhoRel322($pasta . '/' . $arq)];
  });
  echo json_encode(array_merge(['ok' => empty($r['erro'])], $r), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

if ($acao322 === 'salvar-foto') {
  $id = (string) ($data['id'] ?? ''); $mapaId = (string) ($data['mapaId'] ?? 'sem-mapa'); $mapaNome = (string) ($data['mapaNome'] ?? '');
  $hash = (string) ($data['hash'] ?? ''); $meta = $data['metaJson'] ?? null; $img = $data['dataUrl'] ?? null;
  if ($id === '' || !is_string($meta) || $meta === '' || $meta[0] !== '{') { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'foto inválida']); exit; }
  if (is_string($img) && strlen($img) > $LIMITE_FOTO) { http_response_code(413); echo json_encode(['ok' => false, 'erro' => 'foto grande demais']); exit; }
  $pasta = ($AP323 ? pastaAparelho323($AP323) . '/fotos/' : pastaDadosAtual() . '/images/fotos/') . slug322($mapaNome, 40) . '__' . slug322($mapaId, 40);   // [323ª]
  $chaveF = $AP323 ? 'ap:' . $AP323['id'] . ':' . $id : $id;
  $r = comIndice322(function (&$idx) use ($id, $chaveF, $hash, $pasta, $meta, $img) {
    $ant = $idx['fotos'][$chaveF] ?? null; $base = slug322($id, 60);
    $mesmaPasta = $ant && ($ant['pasta'] ?? '') === $pasta;
    if ($ant && $mesmaPasta && $hash !== '' && ($ant['hash'] ?? '') === $hash && is_file($pasta . '/' . $base . '.json')) return ['gravado' => false, 'motivo' => 'sem mudanças'];
    $ext = 'jpg';
    if (is_string($img) && preg_match('#^data:image/(png|jpeg|jpg|webp|gif);base64,#i', $img, $mm)) {
      $ext = strtolower($mm[1]) === 'jpeg' ? 'jpg' : strtolower($mm[1]);
      $bin = base64_decode(substr($img, strpos($img, ',') + 1), true);
      if ($bin === false || !gravar322($pasta . '/' . $base . '.' . $ext, $bin)) return ['erro' => 'não consegui gravar a imagem'];
    } else if (!$mesmaPasta && $ant && !empty($ant['imagem']) && is_file($ant['pasta'] . '/' . $ant['imagem'])) {
      @mkdir($pasta, 0777, true); @rename($ant['pasta'] . '/' . $ant['imagem'], $pasta . '/' . $ant['imagem']); $ext = pathinfo($ant['imagem'], PATHINFO_EXTENSION) ?: 'jpg';
    } else if ($ant && !empty($ant['imagem'])) { $ext = pathinfo($ant['imagem'], PATHINFO_EXTENSION) ?: 'jpg'; }
    else if (!is_string($img)) return ['precisaImagem' => true];
    if (!gravar322($pasta . '/' . $base . '.json', $meta)) return ['erro' => 'não consegui gravar os dados da foto'];
    if ($ant && !$mesmaPasta && !empty($ant['pasta']) && is_file($ant['pasta'] . '/' . $base . '.json')) @unlink($ant['pasta'] . '/' . $base . '.json');   // foto foi para outro mapa
    $idx['fotos'][$chaveF] = ['hash' => $hash, 'pasta' => $pasta, 'imagem' => $base . '.' . $ext, 'em' => date('c')];
    return ['gravado' => true, 'arquivo' => caminhoRel322($pasta . '/' . $base . '.' . $ext)];
  });
  echo json_encode(array_merge(['ok' => empty($r['erro'])], $r), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

if ($acao322 === 'arquivar') {
  $tipo = in_array($data['tipo'] ?? '', ['foto', 'item'], true) ? $data['tipo'] : 'mapa'; $id0 = (string) ($data['id'] ?? ''); $id = $AP323 ? 'ap:' . $AP323['id'] . ':' . $id0 : $id0;
  $r = comIndice322(function (&$idx) use ($tipo, $id, $id0) {
    if ($tipo === 'item') { $ant = $idx['itens'][$id] ?? null; if (!$ant) return ['arquivado' => false]; arquivar322($ant['arquivo'], 'itens'); unset($idx['itens'][$id]); return ['arquivado' => true]; }   // [323ª]
    if ($tipo === 'mapa') {
      $ant = $idx['mapas'][$id] ?? null; if (!$ant) return ['arquivado' => false];
      $dest = arquivar322(($ant['pasta'] ?? pastaDadosAtual() . '/text/mapas') . '/' . $ant['arquivo'], 'mapas'); unset($idx['mapas'][$id]);
      return ['arquivado' => (bool) $dest];
    }
    $ant = $idx['fotos'][$id] ?? null; if (!$ant) return ['arquivado' => false];
    $b = slug322($id0, 60);
    arquivar322($ant['pasta'] . '/' . ($ant['imagem'] ?? ''), 'fotos'); arquivar322($ant['pasta'] . '/' . $b . '.json', 'fotos'); unset($idx['fotos'][$id]);
    return ['arquivado' => true];
  });
  echo json_encode(array_merge(['ok' => true], $r)); exit;
}

// [323ª] patrimônios de um aparelho: um .json por item na pasta do aparelho (nada se mistura com o catálogo do PC)
if ($acao322 === 'salvar-item-aparelho') {
  $id = (string) ($data['id'] ?? ''); $pat = (string) ($data['patrimonio'] ?? ''); $hash = (string) ($data['hash'] ?? ''); $json = $data['itemJson'] ?? null;
  if (!$AP323 || $id === '' || !is_string($json) || $json === '' || $json[0] !== '{') { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'item ou aparelho inválido']); exit; }
  if (strlen($json) > $LIMITE_FOTO) { http_response_code(413); echo json_encode(['ok' => false, 'erro' => 'item grande demais (' . round(strlen($json) / 1048576) . ' MB)']); exit; }
  $arq = pastaAparelho323($AP323) . '/itens/' . ($pat !== '' ? slug322($pat, 40) . '__' : '') . slug322($id, 50) . '.json'; $chave = 'ap:' . $AP323['id'] . ':' . $id;
  $r = comIndice322(function (&$idx) use ($chave, $hash, $arq, $json) {
    $ant = $idx['itens'][$chave] ?? null;
    if ($ant && $hash !== '' && ($ant['hash'] ?? '') === $hash && ($ant['arquivo'] ?? '') === $arq && is_file($arq)) return ['gravado' => false, 'motivo' => 'sem mudanças'];
    if (!gravar322($arq, $json)) return ['erro' => 'não consegui gravar ' . caminhoRel322($arq)];
    if ($ant && !empty($ant['arquivo']) && $ant['arquivo'] !== $arq && is_file($ant['arquivo'])) @unlink($ant['arquivo']);   // patrimônio mudou: o nome do arquivo acompanha
    $idx['itens'][$chave] = ['hash' => $hash, 'arquivo' => $arq, 'em' => date('c')];
    return ['gravado' => true, 'arquivo' => caminhoRel322($arq)];
  });
  echo json_encode(array_merge(['ok' => empty($r['erro'])], $r), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
if ($acao322 === 'listar-aparelhos') {
  $out = [];
  foreach (glob(pastaDadosAtual() . '/aparelhos/*', GLOB_ONLYDIR) ?: [] as $d) {
    $j = json_decode(@file_get_contents($d . '/aparelho.json'), true) ?: ['nome' => basename($d)];
    $j['pasta'] = caminhoRel322($d); $j['itens'] = count(glob($d . '/itens/*.json') ?: []); $j['mapas'] = count(glob($d . '/mapas/*.json') ?: []); $j['fotos'] = count(glob($d . '/fotos/*/*.json') ?: []);
    $out[] = $j;
  }
  usort($out, function ($a, $b) { return strcmp($b['ultimoEnvio'] ?? '', $a['ultimoEnvio'] ?? ''); });
  echo json_encode(['ok' => true, 'aparelhos' => $out], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit;
}
if ($acao322 === 'itens-aparelhos') {
  // os .json dos itens vão como texto (sem decodificar: {} vazios continuam {}), um aparelho por vez ou todos
  $so = (string) ($data['aparelhoId'] ?? ''); $partes = [];
  foreach (glob(pastaDadosAtual() . '/aparelhos/*', GLOB_ONLYDIR) ?: [] as $d) {
    $j = json_decode(@file_get_contents($d . '/aparelho.json'), true) ?: []; if ($so !== '' && ($j['id'] ?? '') !== $so) continue;
    $itens = []; foreach (glob($d . '/itens/*.json') ?: [] as $f) { $t = trim((string) @file_get_contents($f)); if ($t !== '' && $t[0] === '{') $itens[] = $t; }
    $mapas = []; foreach (glob($d . '/mapas/*.json') ?: [] as $f) { $t = json_decode(@file_get_contents($f)); if ($t && isset($t->maps)) foreach ($t->maps as $m) $mapas[] = json_encode($m, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); }
    $partes[] = '{"id":' . json_encode($j['id'] ?? basename($d)) . ',"nome":' . json_encode($j['nome'] ?? basename($d), JSON_UNESCAPED_UNICODE) . ',"itens":[' . implode(',', $itens) . '],"mapas":[' . implode(',', $mapas) . ']}';
  }
  echo '{"ok":true,"aparelhos":[' . implode(',', $partes) . ']}'; exit;
}

if ($acao322 === 'restauracao-pastas') {
  // Lê as pastas e monta {maps, mapPhotos} no formato do backup do app (o app importa pelo caminho de sempre).
  $pd = pastaDadosAtual(); $maps = []; $fotos = [];
  foreach (glob($pd . '/text/mapas/*.json') ?: [] as $f) { $j = json_decode(@file_get_contents($f)); if ($j && isset($j->maps) && is_array($j->maps)) foreach ($j->maps as $m) $maps[] = $m; }
  foreach (glob($pd . '/images/fotos/*', GLOB_ONLYDIR) ?: [] as $dir) {
    foreach (glob($dir . '/*.json') ?: [] as $f) {
      $m = json_decode(@file_get_contents($f)); if (!$m || !isset($m->id)) continue;
      $img = glob(substr($f, 0, -5) . '.{jpg,png,webp,gif}', GLOB_BRACE);
      if ($img) { $e = strtolower(pathinfo($img[0], PATHINFO_EXTENSION)); $m->dataUrl = 'data:image/' . ($e === 'jpg' ? 'jpeg' : $e) . ';base64,' . base64_encode(file_get_contents($img[0])); }
      $fotos[] = $m;
    }
  }
  echo '{"ok":true,"backup":' . json_encode(['app' => 'catalogacao-itens', 'tipoArquivo' => 'restauracao-pastas', 'maps' => $maps, 'mapPhotos' => $fotos], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . '}';
  exit;
}

// ---- objetos importados (mesmo formato que a janela "Importar objeto" gera para o .bat do file:///) ----
function tipoValido322($t) { return is_string($t) && preg_match('/^[a-z0-9][a-z0-9-]{0,62}$/', $t); }
function manifesto322() { return raizDoApp322() . '/assets/modelos/js/_novos-objetos.js'; }
function linhaManifesto322($o) {
  $q = function ($v) { return "'" . str_replace(["\\", "'", "\r", "\n"], ["\\\\", "\\'", ' ', ' '], (string) $v) . "'"; };
  $n = function ($v, $p) { $x = is_numeric($v) ? (float) $v : $p; return rtrim(rtrim(number_format($x, 3, '.', ''), '0'), '.') ?: '0'; };
  $m = $o['medidas'] ?? [];
  return 'NovosObjetos.registrar({ tipo: ' . $q($o['tipo']) . ', nome: ' . $q($o['nome'] ?: $o['tipo']) . ', categoria: ' . $q(preg_replace('/[^a-z0-9-]/', '', (string) ($o['categoria'] ?? 'outros')) ?: 'outros')
    . ', criadoEm: ' . $q(preg_replace('/[^0-9TZ:.\-+]/', '', (string) ($o['criadoEm'] ?? date('c')))) . ', w: ' . $n($m['w'] ?? 0.5, 0.5) . ', d: ' . $n($m['d'] ?? 0.5, 0.5) . ', h: ' . $n($m['h'] ?? 0.5, 0.5) . ', y0: ' . $n($m['y0'] ?? 0, 0) . ' });';
}
function malhaJs322($tipo, $nomeObj, $texto, $mats) {
  $opts = '';
  if (is_array($mats) && $mats) {
    $linhas = [];
    foreach ($mats as $nome => $i) {
      if (!is_array($i) || empty($i['corHex']) || !preg_match('/^[0-9a-fA-F]{6}$/', $i['corHex'])) continue;
      $op = (isset($i['opacidade']) && is_numeric($i['opacidade']) && $i['opacidade'] < 1) ? ', opacidade: ' . (float) $i['opacidade'] : '';
      $linhas[] = '    ' . json_encode((string) $nome, JSON_UNESCAPED_UNICODE) . ': { cor: 0x' . strtolower($i['corHex']) . $op . ' }';
    }
    if ($linhas) $opts = ", {\n  materiais: {\n" . implode(",\n", $linhas) . "\n  }\n}";
  }
  return "/* assets/modelos/js/{$tipo}.malha.js\n * GRAVADO PELO SERVIDOR (receive.php, ação instalar-objeto) a partir de \"" . str_replace('*/', '', basename((string) $nomeObj)) . "\".\n"
    . " * NÃO É CÓDIGO DE VERDADE: é o texto do .obj embrulhado numa chamada JS (assim funciona igual por file:/// e por servidor). Ver js/objmeshsource.js.\n */\n"
    . 'window.ObjMeshSource.register(' . json_encode($tipo) . ', ' . json_encode((string) $texto, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . $opts . ");\n";
}
function configJs322($tipo, $nome) {
  return "/* assets/modelos/js/{$tipo}.config.js -- GRAVADO PELO SERVIDOR (ação instalar-objeto).\n * Liga o tipo \"{$tipo}\" à malha estática {$tipo}.malha.js. Edite os eventos abaixo se o objeto precisar de comportamento próprio. */\n"
    . 'window.ObjectAssets.registerModel(' . json_encode($tipo) . ", {\n  malhaEstatica: true,\n  id: " . json_encode($tipo) . ",\n  nome: " . json_encode((string) $nome, JSON_UNESCAPED_UNICODE)
    . ",\n  propriedades: { interativo: true },\n  onModelClick(entity, ctx) { ctx.view3d._showObjectCard3D(entity); },\n});\n";
}
function tirarDoManifesto322($txt, $tipo) {
  $linhas = preg_split('/\r?\n/', $txt); $fora = 0;
  $linhas = array_values(array_filter($linhas, function ($l) use ($tipo, &$fora) {
    if (strpos(ltrim($l), 'NovosObjetos.registrar(') === 0 && strpos($l, "tipo: '" . $tipo . "'") !== false) { $fora++; return false; }
    return true;
  }));
  return [implode("\n", $linhas), $fora];
}
if ($acao322 === 'instalar-objeto') {
  if (raizDoApp322() === null) { http_response_code(409); echo json_encode(['ok' => false, 'erro' => 'este receive.php não está na pasta server/ do app — não sei onde fica assets/modelos/js/']); exit; }
  $o = $data['objeto'] ?? null; $tipo = $o['tipo'] ?? '';
  if (!is_array($o) || !tipoValido322($tipo)) { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'nome do tipo inválido (use letras minúsculas, números e hífen)']); exit; }
  $texto = (string) ($o['obj'] ?? '');
  if ($texto === '' || strlen($texto) > 120 * 1048576 || !preg_match('/^\s*v\s/m', $texto)) { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'o .obj está vazio ou não tem vértices']); exit; }
  $dir = raizDoApp322() . '/assets/modelos/js';
  $ok = gravar322("$dir/$tipo.malha.js", malhaJs322($tipo, $o['nomeObj'] ?? "$tipo.obj", $texto, $o['materiais'] ?? null))
     && gravar322("$dir/$tipo.config.js", configJs322($tipo, $o['nome'] ?? $tipo));
  if (!$ok) { http_response_code(500); echo json_encode(['ok' => false, 'erro' => 'não consegui gravar em assets/modelos/js/ (pasta somente-leitura?)']); exit; }
  $man = manifesto322(); $h = @fopen($man, 'c+');
  if ($h) {
    flock($h, LOCK_EX); $txt = stream_get_contents($h);
    list($txt, $tinha) = tirarDoManifesto322($txt, $tipo);
    $txt = rtrim($txt) . "\n" . linhaManifesto322($o) . "\n";
    ftruncate($h, 0); rewind($h); fwrite($h, $txt); fflush($h); flock($h, LOCK_UN); fclose($h);
  }
  $orig = pastaDadosAtual() . '/3d/importados/' . $tipo;   // os originais, para reinstalar/exportar depois
  if (!is_dir($orig)) @mkdir($orig, 0777, true);
  @file_put_contents($orig . '/' . (preg_replace('/[^A-Za-z0-9._-]/', '_', basename((string) ($o['nomeObj'] ?? "$tipo.obj"))) ?: "$tipo.obj"), $texto);
  if (!empty($o['mtl']) && is_string($o['mtl'])) @file_put_contents($orig . '/' . (preg_replace('/[^A-Za-z0-9._-]/', '_', basename((string) ($o['nomeMtl'] ?? "$tipo.mtl"))) ?: "$tipo.mtl"), $o['mtl']);
  echo json_encode(['ok' => true, 'acao' => 'instalar-objeto', 'tipo' => $tipo, 'substituiu' => !empty($tinha), 'linha' => linhaManifesto322($o),
    'arquivos' => ["assets/modelos/js/$tipo.malha.js", "assets/modelos/js/$tipo.config.js", 'assets/modelos/js/_novos-objetos.js', caminhoRel322($orig) . '/']], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
if ($acao322 === 'excluir-objeto') {
  $tipo = $data['tipo'] ?? '';
  if (raizDoApp322() === null || !tipoValido322($tipo)) { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'tipo inválido']); exit; }
  $man = manifesto322(); $txt = is_file($man) ? file_get_contents($man) : '';
  list($novo, $tinha) = tirarDoManifesto322($txt, $tipo);
  if (!$tinha) { echo json_encode(['ok' => false, 'erro' => 'este objeto não é um objeto importado (não está em _novos-objetos.js) — nada foi apagado']); exit; }
  gravar322($man, $novo);
  $dir = raizDoApp322() . '/assets/modelos/js'; $apagados = [];
  foreach (['malha', 'config', 'glb'] as $e) { $f = "$dir/$tipo.$e.js"; if (is_file($f) && @unlink($f)) $apagados[] = "assets/modelos/js/$tipo.$e.js"; }
  echo json_encode(['ok' => true, 'acao' => 'excluir-objeto', 'apagados' => $apagados, 'originaisMantidos' => caminhoRel322(pastaDadosAtual() . '/3d/importados/' . $tipo) . '/'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
if ($acao322 === 'salvar-arquivo') {
  $sub = trim(str_replace('\\', '/', (string) ($data['pasta'] ?? '3d/exportados')), '/');
  if (!preg_match('#^(3d|images|text|raw|app)(/[A-Za-z0-9._-]+){0,3}$#', $sub)) { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'pasta inválida']); exit; }
  $nome = preg_replace('/[^A-Za-z0-9._-]/', '_', basename((string) ($data['nome'] ?? 'arquivo.bin'))) ?: 'arquivo.bin';
  $bin = isset($data['base64']) ? base64_decode((string) $data['base64'], true) : (string) ($data['texto'] ?? '');
  if ($bin === false) { http_response_code(400); echo json_encode(['ok' => false, 'erro' => 'conteúdo inválido']); exit; }
  $pasta = pastaDadosAtual() . '/' . $sub; $sha = sha1($bin);
  $r = comIndice322(function (&$idx) use ($pasta, $nome, $bin, $sha, $sub) {
    $chave = $sub . '|' . $sha;
    if (!empty($idx['arquivos'][$chave]) && is_file($pasta . '/' . $idx['arquivos'][$chave])) return ['gravado' => false, 'motivo' => 'o mesmo conteúdo já está guardado', 'arquivo' => $sub . '/' . $idx['arquivos'][$chave]];
    $final = $nome; $i = 2; $base = pathinfo($nome, PATHINFO_FILENAME); $ext = pathinfo($nome, PATHINFO_EXTENSION);
    while (is_file($pasta . '/' . $final)) { $final = $base . '-' . $i++ . ($ext !== '' ? '.' . $ext : ''); }
    if (!gravar322($pasta . '/' . $final, $bin)) return ['erro' => 'não consegui gravar'];
    $idx['arquivos'][$chave] = $final;
    return ['gravado' => true, 'arquivo' => $sub . '/' . $final];
  });
  echo json_encode(array_merge(['ok' => empty($r['erro'])], $r), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

// ---------- 6) Envio em lote (backup/email manual) ----------
$dir = pastaDadosAtual() . '/text/recebidos'; // NOVO (07/09/2026): dentro de storage/text/
if (!is_dir($dir)) mkdir($dir, 0777, true);
$fname = $dir . '/catalogo-' . date('Y-m-d_H-i-s') . '.json';
file_put_contents($fname, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

$enviado = false;
if (defined('DESTINO_EMAIL') && DESTINO_EMAIL) {
  $assunto = 'Catalogação de itens — ' . date('d/m/Y H:i');
  $corpo = ($data['textoAcompanhante'] ?? '') . "\n\n";
  foreach (($data['items'] ?? []) as $it) {
    $corpo .= "- Patrimônio: " . ($it['patrimonio'] ?? '—') . " | " . ($it['descricao'] ?? '') . "\n";
  }
  $headers = 'Content-Type: text/plain; charset=UTF-8' . "\r\n" . 'From: ' . (defined('EMAIL_REMETENTE') ? EMAIL_REMETENTE : 'catalogo@localhost');
  $enviado = @mail(DESTINO_EMAIL, $assunto, $corpo, $headers);
}

echo json_encode(['ok' => true, 'salvo' => basename($fname), 'emailEnviado' => $enviado]);
