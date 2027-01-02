# Arquitetura e conexões

O projeto tem três sistemas: o **site público**, o **servidor de votação** e o **processo de publicação**. O Notion é o lugar onde o conteúdo é editado.

```mermaid
flowchart TB
  subgraph Conteudo["Conteúdo"]
    J[("Ideias de jogos")]
    F[("Biblioteca de filmes")]
    A[("Agenda de lives")]
  end
  subgraph PC["Computador do canal"]
    S["server.js<br>porta 3000"]
    D[("data/<br>arquivos JSON")]
    AD["Painel /admin"]
    P["publicar-site.js"]
  end
  subgraph Host["Hostinger"]
    API["api/*.php"]
    C[("api/dados/<br>respostas guardadas")]
    W["Páginas"]
  end
  T["Twitch"]
  E["Steam, IGDB, TMDB e Wikipédia"]
  Y["YouTube, Discord, TikTok e DecAPI"]
  G["GitHub"]

  J --> S
  F --> S
  A --> API
  T <--> S
  E --> S
  S <--> D
  AD <--> S
  S -- "placar.php e capa.php" --> API
  Y --> API
  API <--> C
  API --> W
  P -- "branch site e Release" --> G
  P -- "atualizar.php" --> API
  G -- "arquivos da versão" --> API
```

## 1. Site público

Páginas estáticas em `public/`, hospedadas na Hostinger. Cada página carrega só os módulos JavaScript de que precisa.

| Arquivo em `public/js/` | Função |
|---|---|
| `componentes.js` | Topo, rodapé, convites, menu, ícones e links do canal |
| `ao-vivo.js` | Recebe o placar: por Server-Sent Events no computador do canal e por consulta periódica no site |
| `agenda-dados.js` | Lê o calendário `.ics`, calcula as semanas, compara nomes de jogos e liga cada gravação ao jogo da live. Não depende da página, então pode ser testado sozinho |
| `agenda.js` | Desenha a semana da Início, as próximas lives e o calendário |
| `pecas.js` | Imagens, pontos, cartões de jogo e de vídeo, linhas de live e etapas |
| `opcoes.js`, `roleta.js` | Opções das votações e nome de quem votou |
| `textos-jogos.js` | Frase e resumo de cada jogo |
| `util.js` | Vídeos, playlists, capas, situação do jogo e últimos votos |
| `animacoes.js` | Movimento ao rolar, pontos que acendem, contagem dos números, troca de posição e passagem de uma página para outra |
| `medicao.js` | Aviso de cookies e medição de visitas |
| `tema.js` | Tema claro e escuro |
| `pagina-*.js` | Código próprio de cada página |

### API em PHP (`hostinger/api/`)

| Endereço | Método | Função | Tempo guardado |
|---|---|---|---|
| `placar.php` | GET | Placar, lista de jogos e números enviados pelo servidor de votação | Sempre atual |
| `placar.php` | POST | Recebe o placar e as lives que foram ao ar. Exige chave | |
| `agenda.php` | GET | Agenda em formato iCalendar: hoje e os próximos dias vêm do Notion, e os que já passaram, da Twitch, usada pelo site e por quem assina no celular | 2 min |
| `capa-leve.php` | GET | Versão leve da capa de um filme, criada na primeira visita a `/capas-filmes/<capa>-p.webp` | Fica salva |
| `live.php` | GET | Informa se a live está no ar, com título, jogo e imagem | 60 s |
| `videos.php?canal=` | GET | Vídeos recentes de `gameplays`, `lives` ou `vlogs` | 15 min |
| `playlists.php` | GET | Playlists do canal, com ano e primeiro episódio | 3 h |
| `metas.php` | GET | Metas da conta ric_gameplays no incentive.gg (lista pública, sem chave) | 60 s |
| `cineric.php` | GET | Sessões, datas e filmes do CineRic, com os campos públicos escolhidos um a um em `cineric-notion.php` | 2 min |
| `parcerias.php` | GET | Jogos com "Parceria?" marcado no Notion | 2 min |
| `cinefy.php` | GET | Últimos reacts publicados no canal do Cinefy (lista pública, sem chave) | 15 min |
| `ingresso.php` | GET | Imagem de compartilhamento do CineRic (`/ingresso.jpg`), com o filme da próxima noite | 10 min |
| `numeros.php` | GET | Números do canal para a página Anuncie | 6 h |
| `capa.php` | POST | Recebe a imagem de um filme. Exige chave | |
| `ligar-notion.php` | POST | Guarda o acesso de leitura da agenda. Exige chave | |
| `atualizar.php` | POST | Instala uma versão do site vinda do GitHub. Exige chave | |

Se o Notion ou o YouTube ficarem fora do ar, a API devolve a última resposta válida.

### Regras do servidor (`hostinger/.htaccess`)

Endereços sem `.html`, página única para `/jogos/<nome>`, redirecionamentos dos endereços antigos, página 404 com o status correto e bloqueio das pastas de dados.

## 2. Servidor de votação

`server.js` roda no computador do canal, na porta 3000, sem dependências externas. Ele conta os votos, e o site mostra o resultado.

| Arquivo em `lib/` | Função |
|---|---|
| `twitch.js` | Login, recompensas de RicPoints, recebimento dos resgates e números da Twitch |
| `notion.js` | Leitura das bases de jogos e de filmes |
| `steam.js` | Capa, sinopse, lançamento, desenvolvedora e link da loja |
| `igdb.js` | Gêneros dos jogos, traduzidos para o português, e a arte dos jogos que não estão na lista |
| `lives.js` | O que foi ao ar na Twitch: começo, fim e o jogo que ficou mais tempo |
| `filmes.js` | Dados dos filmes pelo TMDB ou pela Wikipédia |
| `extras.js` | Fichas de jogos que não estão na Steam, como Hytale, Valorant e Roblox |
| `publico.js` | Envio do placar para o site, no máximo uma vez a cada 0,7 s |
| `store.js` | Gravação segura dos arquivos em `data/` |

### Caminho de um voto

1. A Twitch avisa o resgate pelo EventSub (`channel.channel_points_custom_reward_redemption.add`), por WebSocket.
2. O servidor identifica o jogo ou o filme pelo identificador da recompensa. Resgate repetido conta uma vez só.
3. O voto é gravado em `data/votos.json` na hora.
4. O painel e o telão recebem o voto por Server-Sent Events (`/api/ao-vivo`).
5. O placar é enviado para `placar.php`, e o site atualiza em até 3 segundos.

Votos feitos com o programa fechado são recuperados na próxima abertura, pela lista de resgates que a Twitch mantém.

### O que foi ao ar

Com a live no ar, o servidor anota a cada 2 minutos o jogo que está na tela. A cada 15 minutos, lê as gravações da Twitch, que trazem o começo e a duração certos, mesmo de uma live feita com o programa fechado. O resumo das últimas 5 semanas vai para o site, e `agenda.php` monta os dias que já passaram assim:

- Uma linha por live. Partes com menos de 90 minutos de intervalo contam como uma só, e transmissões com menos de 20 minutos ficam de fora.
- O jogo é o que ficou mais tempo no ar. Conversa não conta.
- Sem jogo anotado, vale o que estiver no Notion naquele dia.
- Dia sem live fica vazio, mesmo que estivesse marcado no Notion.
- Com o programa fechado, o dia continua como está no Notion. Quando ele abre, a Twitch atualiza.

### Regras da votação

| | Jogos | Filmes |
|---|---|---|
| Recompensa na Twitch | `Jogo: nome` | `Filme: nome` |
| Custo do voto | 250 RicPoints | 250 RicPoints |
| Meta | 40 votos | 40 votos |
| Ao atingir a meta | O jogo garante a posição na fila, e a recompensa é desligada | O filme vence a rodada, garante uma sessão na live da Twitch, e os votos dos outros voltam a zero |

Custos e metas são ajustados no painel. As recompensas são criadas, atualizadas e desligadas automaticamente conforme a marcação no Notion.

### Rotas

| Rota | Função |
|---|---|
| `/api/estado` | Estado completo da votação |
| `/api/ao-vivo` | Atualizações em tempo real (Server-Sent Events) |
| `/admin` e `/api/admin/*` | Painel: Twitch, recompensas, votos, cinema, Notion, agenda, números do Instagram e Steam |
| `/auth/twitch` e `/auth/callback` | Login da Twitch |

## 3. Publicação

`publicar-site.js` confere a versão, roda os testes, envia os arquivos para a branch `site`, pede à Hostinger que instale aquele commit e cria a Release. O passo a passo está em [OPERACAO.md](OPERACAO.md#publicar-uma-versão).

| Branch ou tag | Conteúdo |
|---|---|
| `main` | Código e documentação da versão mais recente |
| `site` | Só os arquivos que vão para a hospedagem |
| `vX.Y.Z` | Código de cada versão lançada |

## Conexões com outros serviços

| Serviço | Uso | Forma de conexão | Quem conecta |
|---|---|---|---|
| **Notion** | Jogos, filmes e agenda | API oficial, só leitura | Servidor (jogos e filmes) e site (agenda) |
| **Twitch** | Votos, recompensas, seguidores e audiência | API Helix, OAuth e EventSub | Servidor |
| **IGDB** | Gêneros dos jogos | API oficial, com o mesmo aplicativo da Twitch | Servidor |
| **Steam** | Capa, sinopse e link da loja | Endereços públicos da loja | Servidor |
| **TMDB** | Capa, sinopse e dados dos filmes | API oficial, opcional | Servidor |
| **Wikipédia** | Sinopse e pôster quando não há TMDB | API pública | Servidor |
| **YouTube** | Vídeos, playlists e inscritos | Feed RSS e páginas públicas | Site |
| **DecAPI** | Situação da live | API pública | Site |
| **Discord** | Total de membros | Convite público | Site |
| **TikTok** | Total de seguidores | Página pública | Site |
| **Google Tag Manager** | Medição de visitas | Script com consentimento | Navegador do visitante |
| **GitHub** | Código, versões e entrega do site | Git, GitHub CLI e download do commit | Publicação |

Instagram, WhatsApp, Spotify, LivePix, Cinefy, X e Threads aparecem como links. Os números do Instagram são digitados no painel.

## Frequência de atualização

| Dado | Intervalo |
|---|---|
| Placar no site | 3 s com a aba aberta e 15 s em segundo plano |
| Placar no painel e no telão | Na hora |
| Jogos e filmes do Notion | 2 min |
| Agenda | Até 3 min |
| Situação da live | Até 90 s |
| Audiência da Twitch, durante a live | 5 min |
| Dados da Steam | 7 dias |
| Gêneros e dados de filmes | 30 dias |

## Segurança e privacidade

- As chaves de acesso ficam em `data/`, no computador do canal, fora do Git. O site guarda só o acesso de leitura do Notion, em uma pasta fechada para a internet.
- Toda gravação no site exige uma chave secreta. O código publicado contém apenas o resumo criptográfico dela (SHA-256).
- O painel responde só no próprio computador, com conferência de endereço, origem e formato de cada pedido.
- O login da Twitch usa código de uso único contra pedidos forjados e só as permissões de resgates.
- `placar.php` tem uma lista fechada dos campos de cada jogo que podem ser públicos.
- Imagens recebidas são conferidas antes de serem gravadas.
- O Google Analytics grava cookies só depois do aceite. Os nomes exibidos no placar são os nomes públicos de usuário da Twitch.

## Limites conhecidos

- O placar depende do servidor de votação aberto. Com ele fechado, o site mostra o último placar e a data da atualização.
- A página de cada jogo é montada no navegador, a partir de um modelo único.
- As metas vêm do mesmo endereço público que a página incentive.gg/ric_gameplays usa. Ele não tem documentação oficial: se mudar, o ajuste é em `metas.php`.
- Vídeos, playlists e inscritos do YouTube vêm de páginas públicas. Uma mudança no YouTube pode exigir ajuste em `playlists.php` ou `numeros.php`.

## Arquivos de versões anteriores

Continuam no projeto e não fazem parte do site atual: `public/css/site.css`, `public/js/home.js`, `public/js/inicio.js` e `public/js/rodape.js`.

## CineRic e Parcerias

- As duas leituras acontecem no servidor da Hostinger, com a mesma chave da agenda, então funcionam com o PC desligado. Se o Notion não responder, vale a última resposta boa.
- As bases **CineRic**, **Agenda de Lives**, **Lista de jogos** e a **Biblioteca de filmes** precisam estar ligadas à conexão "Votação" do Notion. Sem a CineRic, as noites aparecem sem o tipo ("Indicação do Ric", mês temático ou pedido).
- Só os campos da lista em `testes/cineric.mjs` podem ser lidos para essas páginas. Campo novo precisa entrar na lista.
- O mapa (`public/img/mapa.svg`) foi feito uma vez, com dados do Natural Earth (domínio público). As bandeiras são do projeto circle-flags (licença MIT).
