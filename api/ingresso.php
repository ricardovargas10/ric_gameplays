<?php
// Imagem que aparece quando alguém manda o link do CineRic no WhatsApp ou no Discord (/ingresso.jpg): o ingresso da próxima noite.
// O fundo já vem pronto (ingresso-base.jpg); aqui entram a data, o filme, o gênero, o ano e quem escolheu. Guarda por 10 minutos.
require __DIR__ . '/cineric-notion.php';
// As letras vêm desenhadas em ingresso-letras.png (fonte Inconsolata, todas da mesma largura), para não depender de fonte instalada no servidor.
const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789ÁÀÂÃÄÅÇÉÈÊËÍÌÎÏÑÓÒÔÕÖÚÙÛÜ.,:;!?\'"&/()-+#@_%ºª°$*·´';
const LETRA = 0;
const LETRA_FORTE = 1;

// A próxima noite: a primeira entre os filmes marcados na Agenda e a próxima sexta. Até 5 horas depois do começo, ainda vale a noite atual.
function proximaNoite($d, $agora) {
  $fuso = new DateTimeZone('America/Sao_Paulo');
  $limite = $agora - 5 * 3600;
  $sexta = (new DateTime("@$limite"))->setTimezone($fuso)->setTime(21, 0);
  while ($sexta->format('N') !== '5' || $sexta->getTimestamp() <= $limite) $sexta->modify('+1 day');
  $noite = ['quando' => $sexta->getTimestamp(), 'filme' => null, 'rotulo' => ''];
  foreach ($d['agenda'] ?? [] as $a) {
    $as21 = new DateTime(substr($a['data'], 0, 10) . ' 21:00', $fuso);
    $quando = max($as21->getTimestamp(), strlen($a['data']) > 10 ? strtotime($a['data']) : 0);
    $filme = $d['filmes'][$a['filme']] ?? null;
    if (!$filme || $quando <= $limite || $quando > $noite['quando'] + 3 * 3600) continue;
    $sessao = null;
    foreach ($d['sessoes'] ?? [] as $s) if (in_array($a['filme'], $s['filmes'], true)) $sessao = $s;
    $tipo = $sessao['tipo'] ?? '';
    $rotulo = $tipo === 'Grátis' ? 'Indicação do Ric' : ($tipo === 'Combo' ? $sessao['nome'] : ($tipo === 'Avulso' ? ($sessao['pedidoPor'] ? 'Pedido de ' . $sessao['pedidoPor'] : 'Comunidade') : ''));
    $noite = ['quando' => $quando, 'filme' => $filme, 'rotulo' => $rotulo];
  }
  return $noite;
}
function maiusculas($t) { return mb_strtoupper(strtr((string) $t, ['–' => '-', '—' => '-', '’' => "'", '“' => '"', '”' => '"']), 'UTF-8'); }
function largura($texto, $tam) { return mb_strlen($texto, 'UTF-8') * $tam * .45; }
// escreve com a base da letra em $y; $x é a esquerda, a direita (lado 'd') ou o meio (lado 'm')
function escrever($im, $texto, $x, $y, $tam, $peso = LETRA, $lado = 'm') {
  static $folha = null, $onde = null;
  $folha ??= imagecreatefrompng(__DIR__ . '/ingresso-letras.png');
  $onde ??= array_flip(mb_str_split(LETRAS, 1, 'UTF-8'));
  $l = largura($texto, $tam);
  $x = $lado === 'm' ? $x - $l / 2 : ($lado === 'd' ? $x - $l : $x);
  foreach (mb_str_split($texto, 1, 'UTF-8') as $i => $c) {
    if (!isset($onde[$c])) continue; // letra que não está na folha fica em branco
    $n = $onde[$c];
    imagecopyresampled($im, $folha, (int) round($x + $i * $tam * .45), (int) round($y - $tam * .92), ($n % 30) * 45, (intdiv($n, 30) + $peso * 3) * 124, (int) ceil($tam * .45), (int) round($tam * 1.24), 45, 124);
  }
}
// o nome em até 3 linhas, com a maior letra que couber no espaço
function nomeEmLinhas($nome, $cabeL, $cabeA) {
  for ($tam = 62; $tam >= 18; $tam -= 2) {
    $linhas = [''];
    foreach (explode(' ', $nome) as $p) {
      $tenta = trim(end($linhas) . ' ' . $p);
      if (largura($tenta, $tam) <= $cabeL || end($linhas) === '') $linhas[count($linhas) - 1] = $tenta; else $linhas[] = $p;
    }
    $maior = max(array_map(fn($l) => largura($l, $tam), $linhas));
    if ($maior <= $cabeL && count($linhas) <= 3 && count($linhas) * $tam * .98 <= $cabeA) break;
  }
  return [$tam, $linhas];
}
function desenharIngresso($d, $agora) {
  $n = proximaNoite($d, $agora);
  $f = $n['filme'];
  $quando = (new DateTime('@' . $n['quando']))->setTimezone(new DateTimeZone('America/Sao_Paulo'));
  $dias = ['DOMINGO', 'SEGUNDA', 'TERÇA', 'QUARTA', 'QUINTA', 'SEXTA', 'SÁBADO'];
  $hora = $quando->format('i') === '00' ? $quando->format('G') . 'H' : $quando->format('G') . 'H' . $quando->format('i');
  $im = imagecreatefromjpeg(__DIR__ . '/ingresso-base.jpg');
  $x = 440; $y = 52; $meio = $x + 175; $esq = $x + 42; $dir = $x + 308;
  escrever($im, $dias[(int) $quando->format('w')] . ', ' . $quando->format('d/m') . ", ÀS $hora", $meio, $y + 142, 22);
  if ($f) escrever($im, 'REACT DE:', $meio, $y + 190, 20);
  [$tam, $linhas] = nomeEmLinhas(maiusculas($f ? $f['nome'] : 'React a confirmar'), 266, 84);
  $topo = $y + 240 - count($linhas) * $tam * .98 / 2 + $tam * .8;
  foreach ($linhas as $i => $l) escrever($im, $l, $meio, $topo + $i * $tam * .98, $tam, LETRA_FORTE);
  $dados = $f ? [['GÊNERO', implode('/', array_slice($f['generos'] ?? [], 0, 2))], ['ANO', (string) ($f['ano'] ?? '')], ['ESCOLHA', $n['rotulo']]] : [['LIVE', 'às 19h'], ['REACT', 'às ' . $hora]];
  $dados = array_values(array_filter($dados, fn($l) => $l[1] !== ''));
  foreach ($dados as $i => [$nome, $valor]) {
    $base = $y + 354 + ($i - (count($dados) - 1) / 2) * 34 + 7;
    // nome, pontinhos e valor em uma linha só: 29 letras de largura
    $valor = maiusculas($valor);
    $pontos = max(1, 28 - mb_strlen($nome, 'UTF-8') - mb_strlen($valor, 'UTF-8'));
    $linha = $nome . str_repeat('.', $pontos) . ' ' . $valor;
    escrever($im, $linha, $esq, $base, 266 / (.45 * mb_strlen($linha, 'UTF-8')), LETRA, 'e');
  }
  return $im;
}

header('Content-Type: image/jpeg');
header('Cache-Control: public, max-age=1800');
$dados = __DIR__ . '/dados';
$pronta = "$dados/ingresso.jpg";
if (is_file($pronta) && time() - filemtime($pronta) < 600) { readfile($pronta); exit; }
$guardado = "$dados/cineric.json"; // o que a página do CineRic leu por último
$token = chaveDoNotion();
$d = is_file($guardado) && time() - filemtime($guardado) < 600 ? null : ($token ? montarCineric($token) : null);
$d = $d ? json_decode(json_encode($d), true) : (is_file($guardado) ? json_decode(file_get_contents($guardado), true) : null);
if (!function_exists('imagecreatefrompng')) { readfile(__DIR__ . '/ingresso-base.jpg'); exit; } // sem a biblioteca de imagem, vai só o fundo
$im = desenharIngresso($d ?: [], time());
imagejpeg($im, $pronta, 86);
if (is_file($pronta)) readfile($pronta); else imagejpeg($im, null, 86);
