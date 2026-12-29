<?php
// a Hostinger ignora o ErrorDocument: o .htaccess manda o que não existe para cá
http_response_code(404);
header("Content-Type: text/html; charset=utf-8");
readfile(__DIR__ . "/404.html");
