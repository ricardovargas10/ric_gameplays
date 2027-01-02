<?php
// Jogos com "Parceria?" marcado na Lista de jogos do Notion, para /parcerias, a versão em inglês e o mapa da página Anuncie.
// Só vai para o site o que está escrito aqui. Os últimos campos ainda não existem no Notion: quando forem criados com estes nomes, entram no site sozinhos.
require __DIR__ . '/notion.php';
responderGuardado('parcerias', 120, function ($token) {
  [$status, $linhas] = linhasDaBase($token, BASE_JOGOS, ['filter' => ['property' => 'Parceria?', 'checkbox' => ['equals' => true]]]);
  if ($status !== 200) return null;
  $jogos = [];
  foreach ($linhas as $l) {
    $pr = $l['properties'] ?? [];
    $nome = campoTexto($pr, 'Nome');
    if ($nome === '' || ehExemplo($nome)) continue;
    if (isset($pr['Mostrar no site?']) && !campoMarcado($pr, 'Mostrar no site?')) continue;
    $jogos[] = [
      'id' => semTracos($l['id']),
      'nome' => $nome,
      'estudio' => campoTexto($pr, 'Estúdio') ?: null,
      'pais' => campoEscolha($pr, 'País'),
      'situacao' => campoEscolha($pr, 'Situação da parceria'),
      'capa' => capaDaPagina($l) ?: null,
      'steam' => campoLink($pr, 'Link da Steam'),
      'video' => campoLink($pr, 'Link do vídeo'),
      'corte' => campoLink($pr, 'Link do corte'),
      'textoPt' => campoTexto($pr, 'Texto curto em português') ?: null,
      'textoEn' => campoTexto($pr, 'Texto curto em inglês') ?: null,
      'visualizacoes' => campoNumero($pr, 'Visualizações totais'),
    ];
  }
  return $jogos;
});
