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

// Transforma as linhas do Notion em calendário (.ics): o site lê daqui e quem assina no celular também.
function montarCalendario($linhas, $token = '') {
  $agora = gmdate('Ymd\THis\Z');
  $s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ric Gameplays//Lives//PT-BR', 'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Lives do Ric Gameplays', 'X-WR-TIMEZONE:America/Sao_Paulo', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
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
      if ($cine !== $i) {
        array_push($s, 'BEGIN:VEVENT', "UID:$uid@ric-gameplays", "DTSTAMP:$agora",
          'DTSTART:' . gmdate('Ymd\THis\Z', $i), 'DTEND:' . gmdate('Ymd\THis\Z', $cine ?? $f), 'SUMMARY:' . escaparIcs($nome));
        if ($jogo !== '') $s[] = 'CATEGORIES:' . escaparIcs($jogo);
        if ($capaJogo !== '') $s[] = 'X-CAPA:' . $capaJogo;
        array_push($s, 'URL:https://twitch.tv/ric_gameplays', 'END:VEVENT');
      }
      if ($cine !== null) {
        array_push($s, 'BEGIN:VEVENT', "UID:$uid-cineric@ric-gameplays", "DTSTAMP:$agora",
          'DTSTART:' . gmdate('Ymd\THis\Z', $cine), 'DTEND:' . gmdate('Ymd\THis\Z', max($f, $cine + 3 * 3600)), 'SUMMARY:' . escaparIcs("CineRic: react de $filme"), 'X-FILME:' . escaparIcs($filme));
        if ($capaFilme !== '') $s[] = 'X-CAPA:' . $capaFilme;
        array_push($s, 'URL:https://twitch.tv/ric_gameplays', 'END:VEVENT');
      }
    }
  }
  $s[] = 'END:VCALENDAR';
  return implode("\r\n", $s) . "\r\n";
}
