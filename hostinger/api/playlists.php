<?php
// Playlists públicas do @ric_gameplays (uma por jogo), sem chave.
// Devolve [{ id, titulo, quantos, ano, primeiro, videos }]: ano = quando o primeiro episódio saiu; primeiro = id desse vídeo;
// videos = ids dos 15 mais novos, para saber de qual jogo é um vídeo recente.
// Guarda por 3 horas em dados/. Playlist que não mudou de tamanho não é lida de novo.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=600');

$dados = __DIR__ . '/dados';
if (!is_dir($dados)) mkdir($dados, 0755, true);
if (!is_file($dados . '/.htaccess')) file_put_contents($dados . '/.htaccess', "Require all denied\n");
$cache = "$dados/playlists.json";
if (is_file($cache) && time() - filemtime($cache) < 3 * 3600) { readfile($cache); exit; }

function baixar($url) {
  $ch = curl_init($url);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8, CURLOPT_FOLLOWLOCATION => true,
    CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36',
    CURLOPT_HTTPHEADER => ['Accept-Language: pt-BR,pt;q=0.9']]);
  $r = curl_exec($ch);
  $ok = curl_getinfo($ch, CURLINFO_HTTP_CODE) === 200;
  curl_close($ch);
  return $ok ? (string) $r : '';
}
// o YouTube manda os dados da página em "var ytInitialData = {...};</script>"
function dadosDaPagina($html) {
  $marca = 'var ytInitialData = ';
  $i = strpos($html, $marca);
  if ($i === false) return null;
  $i += strlen($marca);
  $f = strpos($html, ';</script>', $i);
  return $f === false ? null : json_decode(substr($html, $i, $f - $i), true);
}
// junta todos os cartões (lockupViewModel) em qualquer lugar da página
function cartoes($no, &$saida) {
  if (!is_array($no)) return;
  if (isset($no['lockupViewModel'])) { $saida[] = $no['lockupViewModel']; return; }
  foreach ($no as $filho) cartoes($filho, $saida);
}
// primeiro episódio e os vídeos mais novos: { id, data, videos }. As playlists podem estar do mais novo para o mais antigo.
function primeiroEpisodio($id, $quantos) {
  $xml = @simplexml_load_string(baixar("https://www.youtube.com/feeds/videos.xml?playlist_id=$id"));
  if (!$xml) return null;
  $videos = [];
  foreach ($xml->entry as $e) $videos[(string) $e->children('http://www.youtube.com/xml/schemas/2015')->videoId] = (string) $e->published;
  if (!$videos) return null;
  asort($videos);
  $maisAntigo = array_key_first($videos);
  $padrao = ['id' => $maisAntigo, 'data' => $videos[$maisAntigo], 'videos' => array_map('strval', array_keys($videos))];
  if ($quantos <= count($videos)) return $padrao;
  // o feed só traz 15: a página da playlist diz a ordem inteira
  $lista = [];
  cartoes(dadosDaPagina(baixar("https://www.youtube.com/playlist?list=$id")), $lista);
  $ids = [];
  foreach ($lista as $l) if (($l['contentType'] ?? '') === 'LOCKUP_CONTENT_TYPE_VIDEO') $ids[] = $l['contentId'];
  if (!$ids) return $padrao;
  $invertida = array_search($maisAntigo, $ids) > array_search(array_key_last($videos), $ids); // o mais novo vem antes
  $um = $invertida ? end($ids) : $ids[0];
  if (!preg_match('/^[\w-]{11}$/', $um)) return $padrao;
  $pagina = baixar("https://www.youtube.com/watch?v=$um");
  $data = preg_match('/"publishDate":"(\d{4}-\d\d-\d\d)/', $pagina, $m) ? $m[1] : $videos[$maisAntigo];
  return ['id' => $um, 'data' => $data, 'videos' => $padrao['videos']];
}

$antigas = [];
if (is_file($cache)) foreach (json_decode((string) file_get_contents($cache), true) ?: [] as $p) $antigas[$p['id']] = $p;

$achados = [];
cartoes(dadosDaPagina(baixar('https://www.youtube.com/@ric_gameplays/playlists')), $achados);
$saida = [];
foreach ($achados as $l) {
  if (($l['contentType'] ?? '') !== 'LOCKUP_CONTENT_TYPE_PLAYLIST') continue;
  $id = (string) ($l['contentId'] ?? '');
  $titulo = (string) ($l['metadata']['lockupMetadataViewModel']['title']['content'] ?? '');
  if (!preg_match('/^[\w-]{10,60}$/', $id) || $titulo === '') continue;
  // "38 vídeos" ou "Um vídeo"
  $quantos = preg_match('/"text":"(\d+) v/u', json_encode($l, JSON_UNESCAPED_UNICODE), $m) ? (int) $m[1] : 1;
  if (isset($antigas[$id]) && $antigas[$id]['quantos'] === $quantos && $antigas[$id]['primeiro']) {
    $antigas[$id]['titulo'] = $titulo;
    $saida[] = $antigas[$id];
    continue;
  }
  $um = primeiroEpisodio($id, $quantos);
  $saida[] = ['id' => $id, 'titulo' => $titulo, 'quantos' => $quantos,
    'ano' => $um ? (int) substr($um['data'], 0, 4) : null, 'primeiro' => $um['id'] ?? null, 'videos' => $um['videos'] ?? []];
}

if (!$saida) {
  // YouTube fora do ar: devolve a última lista que deu certo, se tiver
  if (is_file($cache)) { readfile($cache); exit; }
  http_response_code(502); echo '[]'; exit;
}
$json = json_encode($saida, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
file_put_contents($cache, $json);
echo $json;
