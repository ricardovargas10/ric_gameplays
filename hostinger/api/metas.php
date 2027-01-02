<?php
// Metas do Ric no incentive.gg (conta ric_gameplays), para as páginas Cinema e Apoie.
// Lê a mesma lista pública que incentive.gg/ric_gameplays usa e guarda por 60 segundos.
// Não precisa de chave. Se o incentive.gg não responder, vale a última lista, por até um dia.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=30');

$dados = __DIR__ . '/dados';
if (!is_dir($dados)) mkdir($dados, 0755, true);
if (!is_file($dados . '/.htaccess')) file_put_contents($dados . '/.htaccess', "Require all denied\n");
$cache = "$dados/metas.json";
$idade = is_file($cache) ? time() - filemtime($cache) : PHP_INT_MAX;
if ($idade < 60) { readfile($cache); exit; }

$conta = 'ric_gameplays';
$ch = curl_init("https://api.incentive.gg/v2/creators/$conta/interactions");
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_USERAGENT => 'Mozilla/5.0']);
$r = curl_exec($ch);
$lista = curl_getinfo($ch, CURLINFO_HTTP_CODE) === 200 ? json_decode((string) $r, true) : null;
curl_close($ch);
if (!is_array($lista)) { echo $idade < 86400 ? file_get_contents($cache) : '[]'; exit; }

$metas = [];
foreach ($lista as $m) {
  if (($m['kind'] ?? '') !== 'goal' || empty($m['goal']['targetAmount'])) continue;
  $metas[] = [
    'id' => $m['id'],
    'nome' => $m['name'],
    'texto' => $m['description'] ?? null,
    'imagem' => empty($m['image']) ? null : "https://cdn.incentive.gg/interactions/goals/{$m['id']}/{$m['image']}",
    'url' => "https://incentive.gg/$conta/meta/{$m['slug']}",
    'atual' => (int) $m['goal']['currentAmount'], // em centavos
    'alvo' => (int) $m['goal']['targetAmount'],
  ];
}
$json = json_encode($metas, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
file_put_contents($cache, $json);
echo $json;
