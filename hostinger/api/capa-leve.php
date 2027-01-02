<?php
// Versão leve da capa de um filme: /capas-filmes/<capa>-p.webp, com até 900 pixels de largura.
// É criada na primeira visita (regra no .htaccess) e fica guardada ao lado da original; as próximas visitas nem passam por aqui.
// Se não der para criar, responde 404 e a página usa a capa original.
$nome = $_GET['nome'] ?? '';
$original = dirname(__DIR__) . '/capas-filmes/' . (is_string($nome) ? $nome : '');
if (!is_string($nome) || !preg_match('/^[a-f0-9-]{20,80}\.(jpg|png|webp|gif)$/', $nome) || !is_file($original) || !function_exists('imagewebp')) { http_response_code(404); exit; }

$imagem = @imagecreatefromstring(file_get_contents($original));
if (!$imagem) { http_response_code(404); exit; }
if (imagesx($imagem) > 900) $imagem = imagescale($imagem, 900);
imagepalettetotruecolor($imagem);
if (!imagewebp($imagem, $original . '-p.webp', 78)) { http_response_code(404); exit; }
header('Content-Type: image/webp');
header('Cache-Control: public, max-age=604800');
readfile($original . '-p.webp');
