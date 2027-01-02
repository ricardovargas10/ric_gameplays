<?php
// Placar do site (ricgameplays.com.br). O PC do Ric manda o placar aqui; o site lê daqui a cada poucos segundos.
// Ler é público. Gravar só com a chave secreta no cabeçalho X-Chave (o arquivo config.php guarda só o resumo dela).
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, max-age=0');
$arquivo = __DIR__ . '/dados/estado.json';

// Só estes campos de cada jogo ficam públicos. O que vier a mais do PC é descartado aqui.
const CAMPOS_JOGO = ['id', 'nome', 'opcao', 'entreLives', 'frequente', 'status', 'tipo', 'plataforma', 'frequencia',
  'preco', 'promo', 'precoSteam', 'votos', 'metaPontos', 'metaVotos', 'ordemMeta', 'capa', 'capaNotion', 'capaVertical', 'fundo', 'sinopse',
  'generos', 'lancamento', 'desenvolvedora', 'lojaUrl', 'lojaNome', 'afiliado'];
function soPublicos($jogos) {
  if (!is_array($jogos)) return [];
  return array_map(fn($j) => is_array($j) ? array_intersect_key($j, array_flip(CAMPOS_JOGO)) : $j, $jogos);
}
function limpar($estado) {
  if (isset($estado['biblioteca'])) $estado['biblioteca'] = soPublicos($estado['biblioteca']);
  foreach (['opcoes', 'frequentes', 'jogandoAgora'] as $l) if (isset($estado['placar'][$l])) $estado['placar'][$l] = soPublicos($estado['placar'][$l]);
  if (isset($estado['placar']['entre']['opcoes'])) $estado['placar']['entre']['opcoes'] = soPublicos($estado['placar']['entre']['opcoes']);
  return $estado;
}

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  $texto = is_file($arquivo) ? (string) file_get_contents($arquivo) : '{}';
  // placar gravado antes desta versão do arquivo: limpa na saída, até o PC mandar o próximo
  if (is_file($arquivo) && filemtime($arquivo) <= filemtime(__FILE__) && is_array($d = json_decode($texto, true))) {
    $texto = json_encode(limpar($d), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  }
  echo $texto;
  exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo '{"erro":"método não permitido"}'; exit; }

require __DIR__ . '/config.php';
$chave = $_SERVER['HTTP_X_CHAVE'] ?? '';
if (!is_string($chave) || !hash_equals(CHAVE_HASH, hash('sha256', $chave))) { http_response_code(403); echo '{"erro":"chave recusada"}'; exit; }

$corpo = file_get_contents('php://input', false, null, 0, 5000000);
$novo = json_decode($corpo, true);
if (!is_array($novo) || !isset($novo['linhas']) || !is_array($novo['linhas'])) { http_response_code(400); echo '{"erro":"pedido inválido"}'; exit; }

if (!is_dir(__DIR__ . '/dados')) mkdir(__DIR__ . '/dados', 0755, true);
if (!is_file(__DIR__ . '/dados' . '/.htaccess')) file_put_contents(__DIR__ . '/dados' . '/.htaccess', "Require all denied
"); // pasta de dados nunca abre pelo navegador
$fp = fopen($arquivo, 'c+');
flock($fp, LOCK_EX);
$atual = json_decode(stream_get_contents($fp), true) ?: [];
foreach ($novo['linhas'] as $l) {
  // o que foi ao ar na Twitch vai para um arquivo à parte: quem usa é a agenda (agenda.php)
  if (($l['id'] ?? '') === 'lives' && is_array($l['dados'] ?? null)) {
    $lives = array_map(fn($x) => array_intersect_key((array) $x, array_flip(['inicio', 'fim', 'jogo', 'titulo', 'capa'])), array_slice($l['dados'], -60));
    file_put_contents(__DIR__ . '/dados/lives.json', json_encode($lives, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX);
    continue;
  }
  // só as linhas que o site usa
  if (isset($l['id']) && in_array($l['id'], ['placar', 'biblioteca', 'numeros'], true)) $atual[$l['id']] = $l['dados'] ?? null;
}
$atual = limpar($atual);
$atual['atualizado'] = (int) round(microtime(true) * 1000);
ftruncate($fp, 0);
rewind($fp);
fwrite($fp, json_encode($atual, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
fflush($fp);
flock($fp, LOCK_UN);
fclose($fp);
echo '{"ok":true}';
