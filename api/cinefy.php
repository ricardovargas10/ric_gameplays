<?php
// Os reacts publicados no Cinefy, do mais novo para o mais antigo (até 6), para a seção do Cinefy na página do CineRic.
// Lê a mesma lista pública que cinefy.gg/ric_gameplays usa e guarda por 15 minutos. Se o Cinefy não responder, vale a última lista.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=300');
$dados = __DIR__ . '/dados';
$cache = "$dados/cinefy.json";
if (is_file($cache) && time() - filemtime($cache) < 900) { readfile($cache); exit; }

function pedir($url) {
  $ch = curl_init($url);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_USERAGENT => 'Mozilla/5.0']);
  $r = curl_exec($ch);
  $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  return $status === 200 ? (string) $r : null;
}

$lista = json_decode((string) pedir('https://api.cinefy.gg/v2/channels/ric_gameplays/videos?limit=6&order=recent'), true);
if (!isset($lista['items'])) { if (is_file($cache)) readfile($cache); else echo '[]'; exit; }
$videos = [];
foreach ($lista['items'] as $v) {
  $id = $v['id'] ?? '';
  $arquivo = $v['thumbnail'] ?? '';
  if (!preg_match('/^[\w-]{6,40}$/', $id) || !preg_match('/^[\w-]+\.(png|jpe?g|webp)$/i', $arquivo)) continue;
  $videos[] = ['id' => $id, 'titulo' => (string) ($v['title'] ?? ''), 'imagem' => "https://cdn.cinefy.gg/videos/$id/thumbnail/$arquivo?width=960&format=webp&quality=70", 'url' => "https://cinefy.gg/watch/$id", 'data' => $v['publishedAt'] ?? null];
}
$json = json_encode($videos, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
file_put_contents($cache, $json, LOCK_EX);
echo $json;
