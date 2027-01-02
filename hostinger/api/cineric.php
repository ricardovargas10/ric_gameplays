<?php
// Dados da página do CineRic (/cinema): sessões, datas e filmes, lidos do Notion. Funciona com o PC do Ric desligado.
require __DIR__ . '/cineric-notion.php';
responderGuardado('cineric', 120, 'montarCineric');
