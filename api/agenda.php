<?php
// Agenda de lives do Ric em formato de calendário (.ics): os próximos dias vêm do Notion e os que já passaram, da Twitch (dados/lives.json, enviado pelo PC). Quem lê as datas no site é public/js/agenda-dados.js.
// A chave do Notion é guardada por ligar-notion.php. Guarda a resposta por 2 minutos em dados/.
// Com ?cineric, sai só o CineRic: é o que o botão "Salve na agenda" da página do cinema usa.
header('Content-Type: text/calendar; charset=utf-8');
header('Cache-Control: public, max-age=60');
require __DIR__ . '/agenda-notion.php';

function mostrar($ics) {
  if (isset($_GET['cineric'])) {
    $ics = preg_replace_callback('/BEGIN:VEVENT.*?END:VEVENT\r\n/s', fn($e) => strpos($e[0], "\r\nX-FILME:") !== false ? $e[0] : '', $ics);
    $ics = str_replace('X-WR-CALNAME:Lives do Ric Gameplays', 'X-WR-CALNAME:CineRic', $ics);
  }
  echo $ics;
}

$dados = __DIR__ . '/dados';
$cache = "$dados/agenda.ics";
$lives = "$dados/lives.json";
if (is_file($cache) && time() - filemtime($cache) < 120 && (!is_file($lives) || filemtime($lives) < filemtime($cache))) { mostrar(file_get_contents($cache)); exit; }

$token = is_file("$dados/notion.php") ? (require "$dados/notion.php") : null;
if (!is_string($token) || $token === '') { mostrar(montarCalendario([])); exit; } // ainda não ligada: calendário vazio

[$status, $d] = consultarAgenda($token);
if ($status !== 200 || !isset($d['results'])) {
  // Notion fora do ar: devolve a última agenda que deu certo, se tiver
  if (is_file($cache)) { mostrar(file_get_contents($cache)); exit; }
  http_response_code(502); exit;
}
$visto = is_file("$dados/estado.json") ? filemtime("$dados/estado.json") : null; // com o programa aberto, o placar chega pelo menos a cada 5 minutos
$ics = montarCalendario($d['results'], $token, is_file($lives) ? (json_decode(file_get_contents($lives), true) ?: []) : [], $visto);
file_put_contents($cache, $ics);
mostrar($ics);
