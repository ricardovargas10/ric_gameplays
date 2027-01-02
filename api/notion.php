<?php
// Leitura do Notion para as páginas do site (CineRic e Parcerias). Aberto direto, não mostra nada.
// A chave do Notion mora em dados/notion.php (guardada por ligar-notion.php) e nunca sai do servidor.
// Cada página monta a resposta campo a campo: o que não está escrito aqui não vai para o site.
require_once __DIR__ . '/agenda-notion.php';
const BASE_CINERIC = '44918ed4-dd2a-8155-9fbe-000bd58f6d4e';
const BASE_FILMES = '7ab23381-a8e9-4195-85fa-4da96e1c23ff';
const BASE_JOGOS = '40218ed4-dd2a-8032-8125-000bc4bfb561';

function chaveDoNotion() {
  $arquivo = __DIR__ . '/dados/notion.php';
  $token = is_file($arquivo) ? (require $arquivo) : null;
  return is_string($token) && $token !== '' ? $token : null;
}
// Um pedido ao Notion. Devolve [status, resposta].
function pedirAoNotion($token, $caminho, $corpo = null) {
  $ch = curl_init('https://api.notion.com/v1' . $caminho);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 10,
    CURLOPT_HTTPHEADER => ["Authorization: Bearer $token", 'Notion-Version: 2025-09-03', 'Content-Type: application/json']]);
  if ($corpo !== null) curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => json_encode($corpo)]);
  $r = curl_exec($ch);
  $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
  curl_close($ch);
  return [$status, json_decode((string) $r, true)];
}
// Todas as linhas de uma base, de 100 em 100. Devolve [status, linhas]; sem acesso à base, status 404 e lista vazia.
function linhasDaBase($token, $base, $corpo = []) {
  $linhas = [];
  $corpo['page_size'] = 100;
  for ($n = 0; $n < 10; $n++) {
    [$status, $d] = pedirAoNotion($token, "/data_sources/$base/query", $corpo);
    if ($status !== 200 || !isset($d['results'])) return [$status ?: 502, []];
    $linhas = array_merge($linhas, $d['results']);
    if (empty($d['has_more'])) break;
    $corpo['start_cursor'] = $d['next_cursor'];
  }
  return [200, $linhas];
}

/* ---------- campos ---------- */
function semTracos($id) { return str_replace('-', '', (string) $id); }
function campoTexto($pr, $nome) { return textoNotion($pr[$nome]['title'] ?? $pr[$nome]['rich_text'] ?? []); }
function campoEscolha($pr, $nome) { return $pr[$nome]['select']['name'] ?? $pr[$nome]['status']['name'] ?? null; }
function campoLista($pr, $nome) { return array_column($pr[$nome]['multi_select'] ?? [], 'name'); }
function campoMarcado($pr, $nome) { return ($pr[$nome]['checkbox'] ?? false) === true; }
function campoData($pr, $nome) { return $pr[$nome]['date']['start'] ?? null; }
function campoNumero($pr, $nome) { return $pr[$nome]['number'] ?? null; }
function campoLigacoes($pr, $nome) { return array_map('semTracos', array_column($pr[$nome]['relation'] ?? [], 'id')); }
// só links https; qualquer outra coisa fica de fora
function campoLink($pr, $nome) {
  $u = trim((string) ($pr[$nome]['url'] ?? campoTexto($pr, $nome)));
  return preg_match('#^https://[^\s"<>]+$#', $u) ? $u : null;
}
// linha de teste: o nome começa com "EXEMPLO"
function ehExemplo($nome) { return (bool) preg_match('/^\s*exemplo\b/iu', (string) $nome); }

// Texto embaixo do título "Sinopse" na página do filme, até o próximo título ou linha divisória. O resto da página é pessoal e não é usado.
function sinopseDaPagina($token, $id) {
  [$status, $d] = pedirAoNotion($token, "/blocks/$id/children?page_size=50");
  if ($status !== 200) return null;
  $partes = [];
  $dentro = false;
  foreach ($d['results'] ?? [] as $b) {
    $tipo = $b['type'] ?? '';
    $texto = textoNotion($b[$tipo]['rich_text'] ?? []);
    if (strpos($tipo, 'heading_') === 0) {
      if ($dentro) break;
      $dentro = (bool) preg_match('/sinopse/iu', $texto);
      continue;
    }
    if (!$dentro) continue;
    if ($tipo === 'divider') break;
    if ($texto !== '' && !preg_match('/^texto aqui$/iu', $texto)) $partes[] = $texto;
  }
  return implode("\n\n", $partes);
}

// Responde em JSON, guardando por alguns segundos em dados/. $montar devolve os dados ou null quando o Notion não responde:
// nesse caso vale a última resposta que deu certo.
function responderGuardado($nome, $segundos, $montar) {
  header('Content-Type: application/json; charset=utf-8');
  header('Cache-Control: public, max-age=60');
  $arquivo = __DIR__ . "/dados/$nome.json";
  if (is_file($arquivo) && time() - filemtime($arquivo) < $segundos) { readfile($arquivo); return; }
  $token = chaveDoNotion();
  $dados = $token ? $montar($token) : null;
  if ($dados === null) {
    if (is_file($arquivo)) { readfile($arquivo); return; }
    http_response_code(502);
    echo '{"erro":"o Notion não respondeu"}';
    return;
  }
  $json = json_encode($dados, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  file_put_contents($arquivo, $json, LOCK_EX);
  echo $json;
}
