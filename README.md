# Ric Gameplays

Site oficial do canal **Ric Gameplays** e sistema de votação da comunidade, em que quem assiste às lives escolhe o próximo jogo e o próximo filme.

**Site:** [ricgameplays.com.br](https://ricgameplays.com.br) · **Lives:** [Twitch](https://twitch.tv/ric_gameplays) e [YouTube](https://youtube.com/@ric_lives), todos os dias às 19h · **Vídeos:** [@ric_gameplays](https://youtube.com/@ric_gameplays) · **Comunidade:** [Discord](https://discord.gg/4jtUT4HGaC)

## Objetivo

- Apresentar o canal e levar o visitante para a live na Twitch e no YouTube.
- Mostrar a agenda da semana, com dia, horário e jogo ou filme de cada live.
- Receber os votos da comunidade, feitos com RicPoints (os pontos do canal na Twitch), e mostrar o placar ao vivo.
- Reunir vídeos, playlists de cada jogo, redes sociais, Discord, WhatsApp e formas de apoio.
- Apresentar às marcas os formatos de patrocínio e um contato comercial.

## O que o site tem

| Página | Endereço | Conteúdo |
|---|---|---|
| Início | `/` | Agenda da semana, jogo em andamento, votação, vídeos recentes e comunidade |
| Agenda | `/agenda` | Lives da semana, gravações anteriores e botão para adicionar as lives ao calendário do celular |
| Jogos | `/jogos` | Jogos em andamento, fila, votação, frequentes, zerados e pausados |
| Todos os jogos | `/biblioteca` | Lista completa, com busca e filtro por gênero |
| Página do jogo | `/jogos/<nome>` | Situação no canal, próxima live, primeiro e último episódio e ficha |
| Votação | `/votacao` | Jogos na disputa com votos ao vivo, como votar e etapas do jogo no canal |
| Cinema (CineRic) | `/cinema` | Ingresso da semana, próximas noites, mês temático e votação de filmes |
| Parcerias | `/parcerias` | Página para estúdios de jogos |
| Vídeos | `/videos` | Vídeos recentes, campanhas por jogo, lives completas e vlogs |
| Links | `/links` | Todos os links do canal, para a bio das redes |
| Sobre, Apoie, Anuncie | `/sobre` `/apoie` `/anuncie` | O canal, o setup, como apoiar e informações para marcas |
| Telão | `/telao` | Placar em 1920x1080, exibido durante a live |

O detalhe de cada página está em [docs/PAGINAS.md](docs/PAGINAS.md).

## Como funciona

```mermaid
flowchart LR
  Notion[("Notion<br>jogos, filmes e agenda")]
  Twitch["Twitch<br>resgates de RicPoints"]
  PC["Servidor de votação<br>Node.js, no computador do canal"]
  Site["Site na Hostinger<br>HTML, CSS, JavaScript e PHP"]
  YouTube["YouTube, Discord e TikTok<br>dados públicos"]
  Visitante(["Visitante"])

  Notion -- "jogos e filmes, a cada 2 min" --> PC
  Twitch -- "cada voto, na hora" --> PC
  PC -- "placar e lista de jogos" --> Site
  Notion -- "agenda, a cada 2 min" --> Site
  YouTube -- "vídeos, playlists e números" --> Site
  Site -- "placar a cada 3 s" --> Visitante
```

1. O viewer resgata uma recompensa na Twitch, como `Jogo: Red Dead Redemption 2`.
2. O servidor de votação recebe o resgate na hora, soma o voto e envia o placar para o site.
3. O site atualiza o placar de quem está com a página aberta em até 3 segundos.
4. A agenda, os vídeos e as playlists são lidos pelo próprio site e funcionam com o computador do canal desligado.

## Tecnologias

| Parte | Tecnologia |
|---|---|
| Páginas | HTML, CSS e JavaScript puros, com módulos ES e Web Components. Sem framework e sem etapa de build |
| Hospedagem | Hostinger, com PHP 8.3 e Apache (`.htaccess`) |
| Servidor de votação | Node.js 22.4 ou mais novo, sem dependências externas |
| Conteúdo | Notion (API 2025-09-03) |
| Tempo real | Twitch EventSub por WebSocket e Server-Sent Events no painel e no telão |
| Fichas dos jogos | Loja da Steam e IGDB |
| Fichas dos filmes | Notion, TMDB e Wikipédia |
| Medição | Google Tag Manager e Google Analytics, com modo de consentimento (LGPD) |
| Fontes | Inter Tight nas páginas, Bebas Neue e Inter no telão, servidas pelo próprio site |
| Versões | Git, GitHub Releases, SemVer e Keep a Changelog |

## Estrutura de pastas

```
public/       páginas, estilos, scripts, fontes e imagens do site
hostinger/    regras do Apache e API em PHP
privado/      painel de administração, aberto só no computador do canal
lib/          integrações do servidor: Notion, Twitch, Steam, IGDB, filmes e publicação
testes/       testes da agenda e das versões, com uma agenda de exemplo
exemplo/      lista de jogos usada quando o Notion não está conectado
docs/         documentação técnica
server.js     servidor de votação (porta 3000)
previa.js     prévia do site no computador (porta 3100)
publicar-site.js   publica uma versão e cria a Release
versao.js     regras dos números de versão
```

A pasta `data/`, com votos e chaves de acesso, existe só no computador do canal e nunca é enviada ao GitHub.

## Rodar no computador

Requisito: [Node.js](https://nodejs.org) 22.4 ou mais novo.

```bash
node server.js    # votação e painel: http://localhost:3000 e http://localhost:3000/admin
node previa.js    # prévia do site: http://localhost:3100
```

Para conferir os testes:

```bash
node testes/agenda.mjs
node testes/versao.mjs
```

## Documentação

| Documento | Assunto |
|---|---|
| [docs/PAGINAS.md](docs/PAGINAS.md) | O que cada página mostra e de onde vem cada dado |
| [docs/ARQUITETURA.md](docs/ARQUITETURA.md) | Sistemas, conexões, API, atualização dos dados e segurança |
| [docs/DADOS.md](docs/DADOS.md) | Bases do Notion, arquivos e formato dos dados |
| [docs/DESIGN.md](docs/DESIGN.md) | Cores, tipografia, grade, componentes, movimento e textos |
| [docs/OPERACAO.md](docs/OPERACAO.md) | Configuração, uso no dia a dia, publicação e solução de problemas |
| [CHANGELOG.md](CHANGELOG.md) | Histórico de versões |

## Créditos

Site e identidade visual: Temeron, estúdio do Ric.

As fontes Inter Tight, Bebas Neue e Inter seguem a SIL Open Font License 1.1, com os textos em `public/fonts/`. Capas e imagens de jogos e filmes pertencem aos seus donos e aparecem só para identificar cada obra. Contato: contato.ricgameplays@gmail.com.
