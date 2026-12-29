# Histórico de versões

Todas as mudanças do site Ric Gameplays ficam anotadas aqui.

O formato segue o [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/) e os números seguem o
[Semantic Versioning](https://semver.org/lang/pt-BR/) (MAJOR.MINOR.PATCH):

- **Primeiro número** (1.0.0, 2.0.0…): o site muda por inteiro, como um novo visual ou uma nova estrutura.
- **Número do meio** (1.1.0, 1.2.0…): página ou recurso novo.
- **Último número** (1.1.1, 1.1.2…): correção, texto ou ajuste pequeno.

Toda publicação é uma **Release**. Não existe Pre-release: o que ainda está em teste fica em "Ainda não lançado" e na prévia do PC.

## [Ainda não lançado]

## [2.1.4] - 2026-12-29

### Alterado
- **Cinema**: os filmes escolhidos na votação são transmitidos na live da Twitch, e o VOD fica no Cinefy.

### Corrigido
- E-mail de contato único em todas as páginas: contato.ricgameplays@gmail.com.
- Custo e meta da votação de filmes na documentação: 250 RicPoints e 40 votos.

### Removido
- Links de overlay no painel.
- Site antigo na Vercel e o envio do placar para ele.

## [2.1.3] - 2026-12-29

### Novo
- **Documentação técnica** no GitHub: páginas, arquitetura, conexões, bases de dados, design e operação.

### Alterado
- **Todos os jogos** mostra nome, gêneros, lançamento e votação.
- **Anuncie**: texto das ações com a comunidade.

## [2.1.2] - 2026-12-29

### Corrigido
- No celular, a hora da live sem imagem aparecia do lado, e não embaixo do nome.
- No celular, a segunda live do mesmo dia ficava fora do lugar.

## [2.1.1] - 2026-12-29

### Corrigido
- A capa do filme não aparecia na agenda.

## [2.1.0] - 2026-12-29

### Novo
- **Filmes na agenda**: sessão de cinema marcada no Notion aparece com o nome e a capa do filme.

### Corrigido
- Nomes de jogos com erro de digitação.

## [2.0.0] - 2026-12-29

### Novo
- **Agenda**: as lives marcadas no Notion, com gravações anteriores e "Adicionar à minha agenda". Dia sem live marcada fica vazio.
- **Playlist do jogo** em cada vídeo recente e na página do jogo, com o ano em que foi jogado, abrindo no primeiro episódio.
- **Agenda da semana** na Início, de domingo a sábado.
- **Cinefy** no rodapé, no Cinema e na página Links.
- **Como votar** em 3 passos, ao lado da votação.
- **Versões do site**: histórico, Release no GitHub e retorno a qualquer versão anterior.

### Alterado
- **Visual** em todas as páginas: 1100px, títulos em cima, cartões com borda fina e fundo pastel em Discord, WhatsApp e Cinefy.
- **Um botão principal por página**: votar, assistir ou seguir. O telão fica em um link discreto na Votação e em Jogos.
- **Página do jogo**: votar ou assistir ao último episódio vem antes da loja.
- **Calendário** aparece na hora, sem aviso de carregamento.
- **Textos** revisados em todas as páginas.
- **Votação** fala em jogos, no lugar de séries. O endereço passa de /series para /votacao, e o antigo continua funcionando.
- **Recompensas da Twitch**: "Série: nome" passa a "Jogo: nome", sem perder votos.
- **Início** em nova ordem: abertura, agenda da semana, votação, vídeos recentes e comunidade.
- **Abertura** da Início sobre as lives: onde, quando e qual é a próxima. O botão muda de Seguir na Twitch para Assistir à live durante a transmissão. A foto do Ric ao lado abre a Twitch.
- **Menu** com 5 itens, visível também no celular. Todos os jogos e Cinema ficam em abas de Jogos e Votação.
- **Placar** da Início com a data da última atualização.

### Removido
- Botões de Spotify e LivePix e jogos frequentes na Início. Os links continuam no rodapé, e os jogos, na página Jogos.

## [1.0.0] - 2026-12-21

Primeira versão numerada: o site que está no ar desde 21/12/2026.

### Novo
- **Início, Jogos, Votação, Biblioteca, Vídeos, Cinema, Sobre, Apoie, Anuncie e Links**.
- **Votação** de séries e de filmes com RicPoints, telão e empates.
- **Canal no WhatsApp** e e-mail de contato na página Links, com cópia em um clique.
- **Política de privacidade, Termos de uso e página 404**.
- **Google Analytics** com aviso de cookies.
