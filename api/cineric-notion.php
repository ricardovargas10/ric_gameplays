<?php
// CineRic: junta as sessões (base CineRic), as datas (base Agenda de Lives) e os filmes (base de filmes). Usado por cineric.php e ingresso.php.
// Só vai para o site o que está escrito aqui, campo a campo. A lista de campos permitidos é conferida por testes/cineric.mjs.
require_once __DIR__ . '/notion.php';

function filmePublico($token, $p, &$sinopses) {
  $pr = $p['properties'] ?? [];
  $id = semTracos($p['id']);
  $lancamento = campoData($pr, 'Lançamento');
  $editado = $p['last_edited_time'] ?? '';
  if (($sinopses[$id]['editado'] ?? null) !== $editado) { // a página só é lida de novo quando muda
    $texto = sinopseDaPagina($token, $p['id']);
    if ($texto !== null) $sinopses[$id] = ['editado' => $editado, 'texto' => $texto];
  }
  return [
    'id' => $id,
    'nome' => campoTexto($pr, 'Título (BR)'),
    'original' => campoTexto($pr, 'Título Original') ?: null,
    'generos' => campoLista($pr, 'Gênero'),
    'duracao' => campoTexto($pr, 'Duração') ?: null,
    'ano' => $lancamento ? (int) substr($lancamento, 0, 4) : null,
    'imdb' => campoLink($pr, 'IMDB'),
    'trailer' => campoLink($pr, 'Trailer'),
    'capa' => capaDaPagina($p) ?: null,
    'sinopse' => ($sinopses[$id]['texto'] ?? '') ?: null,
    'votacao' => campoMarcado($pr, 'Votação?'),
    'noCinefy' => campoEscolha($pr, 'Cinefy') === 'Publicado',
  ];
}

// null = o Notion não respondeu. "sessoes" null = a base CineRic não está ligada à conexão do site.
function montarCineric($token) {
  [$s1, $agenda] = linhasDaBase($token, AGENDA_FONTE, ['filter' => ['property' => 'Filme', 'relation' => ['is_not_empty' => true]], 'sorts' => [['property' => 'Data', 'direction' => 'ascending']]]);
  [$s2, $marcados] = linhasDaBase($token, BASE_FILMES, ['filter' => ['property' => 'Votação?', 'checkbox' => ['equals' => true]]]);
  if ($s1 !== 200 || $s2 !== 200) return null;
  [$s3, $linhas] = linhasDaBase($token, BASE_CINERIC);
  if ($s3 !== 200 && $s3 !== 404) return null;

  $datas = [];
  $usados = []; // filmes que aparecem na agenda ou em uma sessão
  foreach ($agenda as $l) {
    $pr = $l['properties'] ?? [];
    $data = campoData($pr, 'Data');
    if (!$data || ehExemplo(campoTexto($pr, 'Nome'))) continue;
    foreach (campoLigacoes($pr, 'Filme') as $id) { $datas[] = ['data' => $data, 'filme' => $id]; $usados[$id] = true; }
  }
  $sessoes = $s3 === 404 ? null : [];
  foreach ($linhas as $l) {
    $pr = $l['properties'] ?? [];
    $nome = campoTexto($pr, 'Nome');
    if (ehExemplo($nome)) continue;
    $tipo = campoEscolha($pr, 'Tipo');
    $filmes = campoLigacoes($pr, 'Filmes');
    foreach ($filmes as $id) $usados[$id] = true;
    $sessoes[] = ['id' => semTracos($l['id']), 'nome' => $nome, 'tipo' => $tipo, 'status' => campoEscolha($pr, 'Status'),
      'data' => campoData($pr, 'Data'), 'pedidoPor' => $tipo === 'Avulso' ? (campoTexto($pr, 'Pedido por') ?: null) : null, 'filmes' => $filmes];
  }

  $arquivo = __DIR__ . '/dados/sinopses.json';
  $sinopses = is_file($arquivo) ? (json_decode(file_get_contents($arquivo), true) ?: []) : [];
  $antes = $sinopses;
  $filmes = [];
  foreach ($marcados as $p) $filmes[semTracos($p['id'])] = filmePublico($token, $p, $sinopses);
  foreach (array_keys($usados) as $id) {
    if (isset($filmes[$id])) continue;
    [$s, $p] = pedirAoNotion($token, "/pages/$id");
    if ($s === 200) $filmes[$id] = filmePublico($token, $p, $sinopses);
  }
  if ($sinopses !== $antes) file_put_contents($arquivo, json_encode($sinopses, JSON_UNESCAPED_UNICODE), LOCK_EX);
  $filmes = array_filter($filmes, fn($f) => $f['nome'] !== '' && !ehExemplo($f['nome']));
  return ['sessoes' => $sessoes, 'agenda' => $datas, 'filmes' => (object) $filmes];
}
