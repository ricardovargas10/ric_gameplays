# Páginas do site

O que cada página mostra e de onde vem cada dado. As páginas ficam em `public/`, uma por arquivo.

## Partes comuns

Topo, rodapé e convites são Web Components definidos em [`public/js/componentes.js`](../public/js/componentes.js). Uma mudança nesse arquivo vale para o site inteiro.

| Componente | Função |
|---|---|
| `<ric-topo pagina="jogos">` | Marca, menu (Agenda, Jogos, Votação, Vídeos, Sobre, Anuncie), tema claro ou escuro e botão do Discord. No celular, o menu fica na parte de baixo da tela |
| `<ric-rodape>` | Lives, canais, redes sociais, comunidade, páginas do site e links institucionais |
| `<ric-convites>` | Convites do fim das páginas, sempre nesta sequência: Discord, WhatsApp e Cinefy. Os atributos `discord`, `whatsapp` e `cinefy` trocam a frase de cada um |
| `<ric-patrocinio>` | Espaço de patrocínio, com o selo "Patrocínio". Fica oculto quando não há patrocinador ativo |
| `<ric-tema>` | Botão de tema. O site abre no claro e guarda a escolha no navegador |

Os links do canal, o menu e o patrocinador ativo ficam nas constantes `CANAL` e `MENU` do mesmo arquivo.

## Páginas públicas

| Página | Seções, em ordem | Origem dos dados |
|---|---|---|
| **Início** `/` | Abertura · Agenda da semana · Jogo em andamento ou, sem nenhum, a última campanha publicada · Votação de jogos · CineRic, com o filme da próxima noite e os que estão na frente da votação · 3 vídeos recentes, com a playlist e o ano · Convites | Situação da live, agenda, placar, vídeos e playlists |
| **Agenda** `/agenda` | Botões para salvar no iPhone, Mac ou Google Agenda e próxima live · Calendário de domingo a sábado, com botões para mudar de semana · Gravações das lives anteriores | Agenda, lista de jogos e vídeos do canal de lives |
| **Jogos** `/jogos` | Etapas com a quantidade de jogos · Jogos em andamento · Lista por situação: na votação, na fila, toda semana (com os servidores de Hytale), de vez em quando, zerados e em pausa. Situação vazia fica oculta | Placar, lista de jogos e playlists |
| **Todos os jogos** `/biblioteca` | Busca por nome, filtro por gênero e tabela com gênero, ano e situação nas lives | Lista de jogos |
| **Página do jogo** `/jogos/<nome>` | Imagem, situação no canal, próxima live do jogo, primeiro e último episódio, etapa atual, resumo, ficha, loja oficial, episódios recentes e outros jogos | Lista de jogos, agenda, playlists e vídeos |
| **Votação** `/votacao` | Como votar · Jogos na disputa, todos do mesmo tamanho, com um ponto por voto · Etapas do jogo no canal · Últimos votos | Placar |
| **Cinema (CineRic)** `/cinema` | Topo com o ingresso do próximo react · Próximos reacts (5 sextas e os pedidos em outros dias) · React da semana · Três caminhos até o react · Mês temático, conforme o Status no Notion · Votação · Cinefy, com o último react publicado · Incentive · Reacts que já passaram · Perguntas · Comunidade | `api/cineric.php`, `api/cinefy.php`, `api/metas.php` e placar |
| **Vídeos** `/videos` | Os três canais · Vídeos mais recentes · Campanhas por jogo, com o primeiro e o último episódio · Lives completas · Vlogs | Vídeos dos três canais, playlists e agenda |
| **Links** `/links` | Último vídeo ou "Ao vivo agora", lives, canais, redes, comunidade, e-mail com cópia em um clique e "Sobre o Ric" | Situação da live e vídeos |
| **Sobre** `/sobre` | Apresentação, formas de participar, equipamentos e a Temeron | Texto fixo |
| **Apoie** `/apoie` | Inscrição nos três canais, Twitch e compartilhamento · LivePix, sub e Cinefy · Metas do incentive.gg · Como ganhar RicPoints | Texto fixo e metas |
| **Anuncie** `/anuncie` | Formatos · Mapa com os países dos estúdios parceiros · Pedido do mídia kit por e-mail | Texto fixo e `api/parcerias.php` |
| **Parcerias** `/parcerias` | O que o estúdio recebe · Jogos · Perguntas (ocultas até o Ric responder) · Contato | `api/parcerias.php` e `dados/parcerias.json` |
| **Parceria** `/parcerias/<jogo>` | Capa, estúdio, país, vídeo, cortes, Steam e ficha | Os mesmos da página Parcerias |
| **Privacidade** e **Termos** | Política de privacidade (LGPD) e regras de uso | Texto fixo |
| **404** | Aviso com links para a Início e para Jogos, com status 404 | Texto fixo |

## Textos dos jogos

[`textos-jogos.js`](../public/js/textos-jogos.js) monta a frase de cada jogo a partir da situação dele no canal e guarda um resumo escrito para o site. Jogo novo sem resumo usa a sinopse do Notion ou da Steam.

## Jogo de cada live gravada

O nome do jogo vem da agenda. A gravação é ligada à live marcada pelo número ("LIVE 001/27") ou, sem número, pela data. Live que não estava na agenda aparece só com o número.

## Telas da live

| Endereço | Uso |
|---|---|
| `/telao` | Votação de jogos em 1920x1080, com o nome de cada pessoa que vota |
| `/telao?lista=cinema` | Votação de filmes |
| `/telao?lista=frequentes` | Vitrine dos jogos frequentes |

O telão usa sempre o tema claro, reserva o canto superior direito para a câmera, encolhe por inteiro em telas menores e tem o link "Voltar para o site".

## Regras da agenda

- O calendário mostra só as lives marcadas no Notion. Dia sem marcação fica vazio.
- A semana vai de domingo a sábado, no horário de Brasília.
- Live sem horário definido aparece às 19h.
- A capa vem da lista de jogos ou, no CineRic, da ficha do filme.
- Um dia pode ter mais de uma live, em ordem de horário.

## Redirecionamentos

| Endereço antigo | Destino |
|---|---|
| `/series` | `/votacao` |
| `/frequentes` | `/jogos#frequentes` |
| `/admin` | `/` (o painel existe só no computador do canal) |

## Site em inglês

- O botão EN/PT do topo troca o idioma do site inteiro e guarda a escolha no navegador (`js/idioma.js`). O desenho é o mesmo.
- Os textos em inglês ficam em `public/js/textos-en.js`: à esquerda a frase em português, à direita a tradução. Datas, votos e nomes de jogos seguem as regras do fim do arquivo.
- Mudou um texto em português? Mude a tradução junto. `testes/traducao.mjs` acusa o que ficou sem tradução nas páginas.
- Para mandar um link já em inglês, use `/en/` antes da página: `ricgameplays.com.br/en/parcerias`.
- Títulos de vídeos continuam em português, como estão no YouTube.
