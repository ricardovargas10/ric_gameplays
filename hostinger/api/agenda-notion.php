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

// Transforma as linhas do Notion em calendário (.ics): o site lê daqui e quem assina no celular também.
function montarCalendario($linhas) {
  $agora = gmdate('Ymd\THis\Z');
  $s = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Ric Gameplays//Lives//PT-BR', 'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Lives do Ric Gameplays', 'X-WR-TIMEZONE:America/Sao_Paulo', 'REFRESH-INTERVAL;VALUE=DURATION:PT1H', 'X-PUBLISHED-TTL:PT1H'];
  foreach ($linhas as $l) {
    $pr = $l['properties'] ?? [];
    $data = $pr['Data']['date'] ?? null;
    if (empty($data['start'])) continue;
    $jogo = textoNotion($pr['Nome do jogo']['rollup']['array'][0]['title'] ?? []);
    $filme = textoNotion($pr['Nome do filme']['rollup']['array'][0]['title'] ?? []);
    // a imagem da coluna Capa do filme: o link do Notion vale 1 hora, e a agenda é relida a cada 2 minutos
    $arquivo = $pr['Capa do filme']['rollup']['array'][0]['files'][0] ?? [];
    $capa = $arquivo['file']['url'] ?? $arquivo['external']['url'] ?? '';
    if (!preg_match('#^https://[^\s"<>]+$#', $capa)) $capa = '';
    $nome = textoNotion($pr['Nome']['title'] ?? []);
    if ($jogo === '' && $filme !== '') $nome = $filme; // sessão de cinema: vale o nome do filme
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
      array_push($s, 'BEGIN:VEVENT', 'UID:' . ($l['id'] ?? md5($nome)) . '-' . gmdate('Ymd', $i) . '@ric-gameplays', "DTSTAMP:$agora",
        'DTSTART:' . gmdate('Ymd\THis\Z', $i), 'DTEND:' . gmdate('Ymd\THis\Z', $f), 'SUMMARY:' . escaparIcs($nome));
      if ($jogo !== '') $s[] = 'CATEGORIES:' . escaparIcs($jogo);
      elseif ($filme !== '' && $capa !== '') $s[] = 'X-CAPA:' . $capa;
      array_push($s, 'URL:https://twitch.tv/ric_gameplays', 'END:VEVENT');
    }
  }
  $s[] = 'END:VCALENDAR';
  return implode("\r\n", $s) . "\r\n";
}
