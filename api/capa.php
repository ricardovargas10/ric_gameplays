<?php
// Capas dos filmes do cinema. O PC do Ric baixa a imagem da coluna Capa do Notion (link que expira) e manda uma cópia aqui.
// Só grava com a chave secreta no cabeçalho X-Chave (a mesma do placar). A imagem fica em /capas-filmes/.
header('Content-Type: application/json; charset=utf-8');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo '{"erro":"método não permitido"}'; exit; }

require __DIR__ . '/config.php';
$chave = $_SERVER['HTTP_X_CHAVE'] ?? '';
if (!is_string($chave) || !hash_equals(CHAVE_HASH, hash('sha256', $chave))) { http_response_code(403); echo '{"erro":"chave recusada"}'; exit; }

$nome = $_GET['nome'] ?? '';
if (!is_string($nome) || !preg_match('/^[a-f0-9-]{20,80}\.(jpg|png|webp|gif)$/', $nome)) { http_response_code(400); echo '{"erro":"nome inválido"}'; exit; }

$corpo = file_get_contents('php://input', false, null, 0, 10000000);
if ($corpo === false || strlen($corpo) < 100 || @getimagesizefromstring($corpo) === false) { http_response_code(400); echo '{"erro":"não é imagem"}'; exit; }

$pasta = dirname(__DIR__) . '/capas-filmes';
if (!is_dir($pasta)) mkdir($pasta, 0755, true);
// a imagem antiga do mesmo filme sai (o nome começa com o id do filme)
$id = explode('-', $nome)[0];
foreach (glob($pasta . '/' . $id . '-*') ?: [] as $velho) if (basename($velho) !== $nome) @unlink($velho);
file_put_contents($pasta . '/' . $nome, $corpo);
echo '{"ok":true}';
