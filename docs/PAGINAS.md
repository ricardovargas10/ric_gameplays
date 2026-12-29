# Páginas do site

O que cada página mostra e de onde vem cada dado. As páginas ficam em `public/`, uma por arquivo.

## Partes comuns

Topo, rodapé e convites são Web Components definidos em [`public/js/componentes.js`](../public/js/componentes.js). Uma mudança nesse arquivo vale para o site inteiro.

| Componente | Função |
|---|---|
| `<ric-topo pagina="jogos">` | Marca, menu (Agenda, Jogos, Votação, Vídeos, Sobre), tema claro ou escuro, botões da Twitch e do Discord |
| `<ric-rodape>` | Lives, redes sociais, canais, comunidade e links institucionais |
| `<ric-discord>` | Convite para o Discord. Com o atributo `completo`, mostra a lista de motivos |
| `<ric-whatsapp>` | Convite para o canal de avisos de live |
| `<ric-patrocinio>` | Espaço de patrocínio, com o selo "Patrocínio". Fica oculto quando não há patrocinador ativo |
| `<ric-tema>` | Botão de tema. O site abre no claro e guarda a escolha no navegador |

Os links do canal, o menu e o patrocinador ativo ficam nas constantes `CANAL` e `MENU` do mesmo arquivo.

## Páginas públicas

| Página | Seções, em ordem | Origem dos dados |
|---|---|---|
| **Início** `/` | Abertura com a próxima live e a foto que abre a Twitch · Agenda da semana · Como votar e placar resumido · 3 vídeos recentes com a playlist e o ano · Discord e WhatsApp | Agenda, situação da live, placar, vídeos e playlists |
| **Agenda** `/agenda` | Adicionar à minha agenda (Google, iPhone, Mac e Outlook) · Semana de domingo a sábado, com botões para mudar de semana · Gravações das lives anteriores | Agenda, lista de jogos e vídeos do canal de lives |
| **Jogos** `/jogos` | Jogando agora · Na fila · Na votação · Frequentes, com os servidores de Hytale · Zerados, com o ano · Pausados. Seção vazia fica oculta | Placar, lista de jogos e playlists |
| **Todos os jogos** `/biblioteca` | Busca, filtros por votação, frequentes e gênero, e ordenação. Tabela no computador e lista no celular | Lista de jogos |
| **Página do jogo** `/jogos/<nome>` | Imagem, situação no canal, sinopse, ficha, botão de votar ou assistir, loja oficial, playlists por ano, episódios recentes e outros jogos | Lista de jogos, playlists e vídeos |
| **Votação** `/votacao` | Placar ao vivo, quem está na frente, últimos votos e como votar | Placar |
| **Cinema** `/cinema` | Próximas sessões, filmes na disputa com sinopse e votos, como votar, filmes já assistidos e convite para o Discord. As sessões são transmitidas na live da Twitch, e o VOD fica no Cinefy | Placar |
| **Vídeos** `/videos` | Gameplays, Lives, Vlogs e Cinefy | Vídeos dos três canais |
| **Links** `/links` | Último vídeo ou "Ao vivo agora", lives, canais, redes, comunidade e e-mail com cópia em um clique | Situação da live e vídeos |
| **Sobre** `/sobre` | Apresentação, rotina do canal, setup e a Temeron | Texto fixo |
| **Apoie** `/apoie` | RicPoints, apoio sem custo, LivePix e sub | Texto fixo e custo do voto |
| **Anuncie** `/anuncie` | Formatos, números do canal e contato | Números do canal |
| **Privacidade** e **Termos** | Política de privacidade (LGPD) e regras de uso | Texto fixo |
| **404** | Aviso com links para a Início e para Jogos, com status 404 | Texto fixo |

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
- A capa vem da lista de jogos ou, nas sessões de cinema, da ficha do filme.
- Um dia pode ter mais de uma live, em ordem de horário.

## Redirecionamentos

| Endereço antigo | Destino |
|---|---|
| `/series` | `/votacao` |
| `/frequentes` | `/jogos#frequentes` |
| `/admin` | `/` (o painel existe só no computador do canal) |
