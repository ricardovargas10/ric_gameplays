<?php
// Agenda de lives do Ric, lida do Notion, em formato de calendário (.ics). Quem lê as datas no site é public/js/agenda-dados.js.
// A chave do Notion é guardada por ligar-notion.php. Guarda a resposta por 2 minutos em dados/.
header('Content-Type: text/calendar; charset=utf-8');
header('Cache-Control: public, max-age=60');
require __DIR__ . '/agenda-notion.php';

$dados = __DIR__ . '/dados';
$cache = "$dados/agenda.ics";
if (is_file($cache) && time() - filemtime($cache) < 120) { readfile($cache); exit; }

$token = is_file("$dados/notion.php") ? (require "$dados/notion.php") : null;
if (!is_string($token) || $token === '') { echo montarCalendario([]); exit; } // ainda não ligada: calendário vazio

[$status, $d] = consultarAgenda($token);
if ($status !== 200 || !isset($d['results'])) {
  // Notion fora do ar: devolve a última agenda que deu certo, se tiver
  if (is_file($cache)) { readfile($cache); exit; }
  http_response_code(502); exit;
}
$ics = montarCalendario($d['results'], $token);
file_put_contents($cache, $ics);
echo $ics;
