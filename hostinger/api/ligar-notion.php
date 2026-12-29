<?php
// Guarda a chave do Notion no site, para a agenda funcionar com o PC do Ric desligado.
// Só aceita pedido com a chave secreta no cabeçalho X-Chave (a mesma do placar), feito pelo botão do painel /admin no PC.
// A chave do Notion fica em dados/ (fechada para o navegador) e nunca volta em nenhuma resposta.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo '{"erro":"método não permitido"}'; exit; }

require __DIR__ . '/config.php';
require __DIR__ . '/agenda-notion.php';
$chave = $_SERVER['HTTP_X_CHAVE'] ?? '';
if (!is_string($chave) || !hash_equals(CHAVE_HASH, hash('sha256', $chave))) { http_response_code(403); echo '{"erro":"chave recusada"}'; exit; }

$corpo = json_decode((string) file_get_contents('php://input', false, null, 0, 5000), true);
$token = is_array($corpo) ? ($corpo['token'] ?? '') : '';
if (!is_string($token) || !preg_match('/^(ntn_|secret_)[A-Za-z0-9_-]{20,200}$/', $token)) { http_response_code(400); echo '{"erro":"chave do Notion em formato inválido"}'; exit; }

// só guarda se o Notion deixar ler a agenda
[$status, $d] = consultarAgenda($token);
if ($status !== 200 || !isset($d['results'])) {
  http_response_code(422);
  echo json_encode(['erro' => $status === 404 ? 'sem-acesso' : "o Notion respondeu $status"], JSON_UNESCAPED_UNICODE);
  exit;
}

$dados = __DIR__ . '/dados';
if (!is_dir($dados)) mkdir($dados, 0755, true);
if (!is_file("$dados/.htaccess")) file_put_contents("$dados/.htaccess", "Require all denied\n");
file_put_contents("$dados/notion.php", '<?php return ' . var_export($token, true) . ";\n", LOCK_EX);
chmod("$dados/notion.php", 0600);
if (function_exists('opcache_invalidate')) opcache_invalidate("$dados/notion.php", true);
file_put_contents("$dados/agenda.ics", montarCalendario($d['results'], $token));
echo json_encode(['ok' => true, 'lives' => count($d['results'])]);
