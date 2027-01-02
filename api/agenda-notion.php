<?php
// Leitura da agenda de lives no Notion (base agenda_lives_database). Usado por agenda.php e ligar-notion.php; aberto direto, não mostra nada.
const AGENDA_FONTE = '44518ed4-dd2a-81a6-bc24-000b83b3999e';

// Pergunta ao Notion pelas lives de 35 dias atrás em diante. Devolve [status, resposta].
function consultarAgenda($token, $quantas = 100) {
  $corpo = [
    'filter' => ['property' => 'Data', 'date' => ['on_or_after' => gmdate('Y-m-d', time() - 35 * 86400)]],
    'sorts' => [['property' => 'Data', 'direction' => 'ascending']],
    'page_size' => $quantas,
  ];
  $ch = curl_init('https://api.notion.com/v1/data_sources/' . AGENDA_FONTE . '/query');
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10, CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => json_encode($corpo),
    CURLOPT_HTTPHEADER => ["Authorization: Bearer $token", 'Notion-Version: 2025-09-03', 'Content-Type: application/json']]);
  $r = curl_exec($ch);
  $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  return [$status, json_decode((string) $r, true)];
}

function textoNotion($partes) {
  $t = '';
  foreach (is_array($partes) ? $partes : [] as $p) $t .= $p['plain_text'] ?? '';
  return trim($t);
}
function escaparIcs($t) {
  return str_replace(["\\", ';', ',', "\r", "\n"], ["\\\\", '\;', '\,', '', ' '], $t);
}

// Imagem de um filme ou jogo: a coluna Capa da página dele; sem ela, a capa da página. Devolve '' quando não há imagem.
// O link do Notion vale 1 hora, então fica uma cópia em /capas-filmes/, com o mesmo nome que o PC usa (nomeDaCapa, em server.js).
function capaDaPagina($p) {
  $id = $p['id'] ?? '';
  $arquivo = $p['properties']['Capa']['files'][0] ?? $p['cover'] ?? [];
  $url = $arquivo['file']['url'] ?? $arquivo['external']['url'] ?? '';
  if (!is_string($url) || !preg_match('#^https://[^\s"<>]+$#', $url)) return '';
  if (!isset($arquivo['file']['url'])) return $url; // imagem de fora do Notion: o link não vence

  $origem = explode('?', $url)[0];
  $ext = preg_match('/\.(jpe?g|png|webp|gif)$/i', $origem, $m) ? str_replace('jpeg', 'jpg', strtolower($m[1])) : 'jpg';
  $filme = str_replace('-', '', $id);
  $nome = $filme . '-' . substr(sha1($origem), 0, 10) . '.' . $ext;
  $pasta = dirname(__DIR__) . '/capas-filmes';
  if (is_file("$pasta/$nome")) return "/capas-filmes/$nome";

  $ch = curl_init($url);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15]);
  $imagem = curl_exec($ch);
  $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  if ($status !== 200 || !is_string($imagem) || strlen($imagem) > 10000000 || @getimagesizefromstring($imagem) === false) return $url;
  if (!is_dir($pasta)) mkdir($pasta, 0755, true);
  if (!file_put_contents("$pasta/$nome", $imagem, LOCK_EX)) return $url;
  foreach (glob("$pasta/$filme-*") ?: [] as $velha) if (basename($velha) !== $nome) @unlink($velha); // trocou a imagem: a antiga sai
  return "/capas-filmes/$nome";
}

// A mesma imagem, pelo número da página. Cada página é lida no máximo uma vez a cada 10 minutos.
function capaPeloId($token, $id) {
  static $capas = null;
  $arquivo = __DIR__ . '/dados/capas.json';
  if ($capas === null) $capas = is_file($arquivo) ? (json_decode(file_get_contents($arquivo), true) ?: []) : [];
  if (isset($capas[$id]) && time() - $capas[$id]['t'] < 600) return $capas[$id]['capa'];
  $ch = curl_init('https://api.notion.com/v1/pages/' . $id);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 8,
    CURLOPT_HTTPHEADER => ["Authorization: Bearer $token", 'Notion-Version: 2025-09-03']]);
  $p = json_decode((string) curl_exec($ch), true);
  $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  if ($status !== 200) return $capas[$id]['capa'] ?? '';
  $capas[$id] = ['t' => time(), 'capa' => capaDaPagina($p)];
  file_put_contents($arquivo, json_encode($capas, JSON_UNESCAPED_SLASHES), LOCK_EX);
  return $capas[$id]['capa'];
}

// As lives marcadas no Notion, uma a uma: ['inicio', 'fim', 'nome', 'jogo', 'filme', 'capa', 'uid']
function livesDoNotion($linhas, $token) {
  $lista = [];
  foreach ($linhas as $l) {
    $pr = $l['properties'] ?? [];
    $data = $pr['Data']['date'] ?? null;
    if (empty($data['start'])) continue;
    $jogo = textoNotion($pr['Nome do jogo']['rollup']['array'][0]['title'] ?? []);
    $filme = textoNotion($pr['Nome do filme']['rollup']['array'][0]['title'] ?? []);
    $idJogo = $pr['Jogo']['relation'][0]['id'] ?? '';
    $idFilme = $pr['Filme']['relation'][0]['id'] ?? '';
    $capaJogo = $idJogo !== '' && $token !== '' ? capaPeloId($token, $idJogo) : '';
    $capaFilme = $idFilme !== '' && $token !== '' ? capaPeloId($token, $idFilme) : '';
    $nome = textoNotion($pr['Nome']['title'] ?? []);
    if (preg_match('/^\s*exemplo\b/iu', $nome)) continue; // linha de teste
    if ($jogo === '' && $filme !== '') $nome = 'Live'; // noite de filme: a live começa antes do CineRic
    if ($nome === '') $nome = $jogo !== '' ? $jogo : 'Live';

    $inicios = [];
    $fim = null;
    if (strlen($data['start']) > 10) { // com horário
      $inicios[] = strtotime($data['start']);
      if (!empty($data['end'])) $fim = strtotime($data['end']);
    } else { // só o dia: vale 19h; de um dia a outro, uma live por dia
      $dia = strtotime($data['start'] . 'T19:00:00-03:00');
      $ultimo = empty($data['end']) ? $dia : strtotime(substr($data['end'], 0, 10) . 'T19:00:00-03:00');
      for ($n = 0; $dia <= $ultimo && $n < 31; $n++, $dia += 86400) $inicios[] = $dia;
    }
    foreach ($inicios as $i) {
      if (!$i) continue;
      $f = $fim && $fim > $i ? $fim : $i + 4 * 3600;
      $uid = ($l['id'] ?? md5($nome)) . '-' . gmdate('Ymd', $i);
      // noite de filme: a live abre no horário marcado e o CineRic começa às 21h (ou junto com a live, se ela começar mais tarde)
      $cine = $filme !== '' ? max($i, strtotime(gmdate('Y-m-d', $i - 3 * 3600) . 'T21:00:00-03:00')) : null;
      if ($cine !== $i) $lista[] = ['inicio' => $i, 'fim' => $cine ?? $f, 'nome' => $nome, 'jogo' => $jogo, 'filme' => '', 'capa' => $capaJogo, 'uid' => $uid];
      if ($cine !== null) $lista[] = ['inicio' => $cine, 'fim' => max($f, $cine + 3 * 3600), 'nome' => "CineRic: react de $filme", 'jogo' => '', 'filme' => $filme, 'capa' => $capaFilme, 'uid' => "$uid-cineric"];
    }
  }
  return $lista;
}

// Os últimos 7 dias mostram o que foi ao ar na Twitch; os mais antigos, hoje e os próximos dias mostram o que está no Notion.
// O Notion só completa o passado: o jogo ou o nome da live ("Live de virada de ano") quando a Twitch não informou o jogo, e o react do CineRic,
// se teve live no dia. Antes da primeira live conhecida da Twitch, fica tudo como está no Notion.
// $visto = última vez que o programa do PC falou com o site. Live marcada que terminaria depois disso continua como está no Notion,
// até o programa abrir de novo e contar o que foi ao ar.
function comPassado($notion, $twitch, $agora, $visto = null) {
  if (!$twitch) return $notion;
  $dia = fn($t) => gmdate('Y-m-d', $t - 3 * 3600); // o Brasil não tem horário de verão: sempre -03:00
  $hoje = $dia($agora);
  $lives = [];
  foreach ($twitch as $l) if (($i = strtotime($l['inicio'] ?? '')) && $i <= $agora) $lives[] = ['inicio' => $i, 'fim' => strtotime($l['fim'] ?? '') ?: $i + 3600] + $l;
  if (!$lives) return $notion;
  $primeiro = max($dia($agora - 7 * 86400), $dia(min(array_column($lives, 'inicio'))));
  $lives = array_filter($lives, fn($l) => $dia($l['inicio']) >= $primeiro);
  $comLive = array_flip(array_map(fn($l) => $dia($l['inicio']), $lives));
  $lista = [];
  $marcadas = []; // dia -> lives do Notion naquele dia, para completar as da Twitch
  foreach ($notion as $e) {
    $d = $dia($e['inicio']);
    $semNoticia = $visto !== null && $e['fim'] > $visto && !isset($comLive[$d]);
    if ($semNoticia || $d > $hoje || $d < $primeiro || ($d === $hoje && (!isset($comLive[$d]) || $e['inicio'] > $agora)) || ($e['filme'] !== '' && isset($comLive[$d]))) $lista[] = $e;
    elseif ($e['filme'] === '') $marcadas[$d][] = $e;
  }
  foreach ($lives as $l) {
    $jogo = (string) ($l['jogo'] ?? '');
    $nome = $jogo !== '' ? $jogo : 'Live';
    $capa = preg_match('#^https://[^\s"<>]+$#', (string) ($l['capa'] ?? '')) ? $l['capa'] : '';
    $d = $dia($l['inicio']);
    $m = empty($marcadas[$d]) ? null : array_shift($marcadas[$d]); // dia que não estava marcado no Notion: vale só a Twitch
    if ($jogo === '' && $m && $m['jogo'] !== '') { $nome = $jogo = $m['jogo']; $capa = $m['capa']; }
    elseif ($jogo === '' && $m && !preg_match('/^(live|react)?( \d+\/\d+)?$/iu', $m['nome'])) $nome = $m['nome'];
    // começo arredondado de 15 em 15 minutos, como na agenda
    $inicio = (int) (round($l['inicio'] / 900) * 900);
    $lista[] = ['inicio' => $inicio, 'fim' => max($l['fim'], $inicio + 900), 'nome' => $nome, 'jogo' => $jogo, 'filme' => '', 'capa' => $capa, 'uid' => 'twitch-' . $l['inicio']];
  }
  usort($lista, fn($a, $b) => $a['inicio'] <=> $b['inicio']);
  return $lista;
}

// Monta o calendário (.ics): o site lê daqui e quem assina no celular também.
function montarCalendario($linhas, $token = '', $twitch = [], $visto = null) {
  $carimbo = gmdate('Ymd\THis\Z');
  $s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ric Gameplays//Lives//PT-BR', 'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Lives do Ric Gameplays', 'X-WR-TIMEZONE:America/Sao_Paulo', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  foreach (comPassado(livesDoNotion($linhas, $token), $twitch, time(), $visto) as $e) {
    array_push($s, 'BEGIN:VEVENT', "UID:{$e['uid']}@ric-gameplays", "DTSTAMP:$carimbo",
      'DTSTART:' . gmdate('Ymd\THis\Z', $e['inicio']), 'DTEND:' . gmdate('Ymd\THis\Z', $e['fim']), 'SUMMARY:' . escaparIcs($e['nome']));
    if ($e['jogo'] !== '') $s[] = 'CATEGORIES:' . escaparIcs($e['jogo']);
    if ($e['filme'] !== '') $s[] = 'X-FILME:' . escaparIcs($e['filme']);
    if ($e['capa'] !== '') $s[] = 'X-CAPA:' . $e['capa'];
    array_push($s, 'URL:https://twitch.tv/ric_gameplays', 'END:VEVENT');
  }
  $s[] = 'END:VCALENDAR';
  return implode("\r\n", $s) . "\r\n";
}
