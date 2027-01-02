# Bases de dados

O projeto não usa banco de dados tradicional. O conteúdo é editado no **Notion**, os votos ficam em **arquivos JSON** no computador do canal e o site mantém **cópias prontas para leitura** na hospedagem.

```mermaid
erDiagram
  JOGOS ||--o{ AGENDA : "live de jogo"
  FILMES ||--o{ AGENDA : "sessão de cinema"
  JOGOS ||--o{ VOTOS : "recebe"
  FILMES ||--o{ VOTOS : "recebe"
  JOGOS {
    title Nome
    select Categoria
    select Status
    checkbox Na_votacao
  }
  FILMES {
    title Titulo_BR
    file Capa
    checkbox Votacao
  }
  AGENDA {
    title Nome
    date Data
    relation Jogo
    relation Filme
  }
  VOTOS {
    string item
    number total
    string ultimos
  }
```

## Notion

### Ideias de jogos

| Coluna | Tipo | Uso |
|---|---|---|
| Nome | Título | Nome do jogo e endereço da página |
| Categoria | Seleção | `Frequente` e `De vez em quando` ficam fora da votação |
| Na votação? | Caixa | Inclui o jogo na votação e cria a recompensa na Twitch |
| Status | Seleção | `Pensando`, `Quero jogar`, `Jogando`, `Pausado`, `Joguei no off`, `Feito` (jogado, sem zerar) ou `Zerado` |
| Modo | Seleção | `Solo`, `Coop`, `Competitivo` ou `Survival` |
| Plataforma | Seleção | Mostrada na página do jogo |
| Preço e Promo | Número | Referência de preço, sem exibição no site |
| Sinopse, Capa, Steam ID, Link de afiliado | Opcionais | Quando preenchidos, valem no lugar dos dados da Steam |

### Biblioteca de filmes (`biblioteca_filmes_database`)

| Coluna | Tipo | Uso |
|---|---|---|
| Título (BR) e Título Original | Texto | Nome do filme |
| Categoria | Seleção | A votação do cinema usa só `Filme` |
| Votação? | Caixa | Inclui o filme na disputa |
| Capa | Arquivo | Imagem 16:9 de uma cena, usada no cinema e na agenda |
| Lançamento, Duração, Gênero, Diretor (a), Elenco principal | Vários | Ficha do filme |
| IMDB, Nota IMDb e Trailer | Links e texto | Ficha do filme |
| Seção "Sinopse" no texto da página | Texto | Sinopse exibida no site |

### Agenda de lives (`agenda_lives_database`)

| Coluna | Tipo | Uso |
|---|---|---|
| Data | Data | Dia da live. Com horário, vale o horário marcado. Sem horário, 19h. Um intervalo de dias cria uma live por dia |
| Jogo | Relação com Ideias de jogos | Nome e capa da live |
| Filme | Relação com a biblioteca de filmes | O filme do CineRic, às 21h |
| Nome | Título | Usado em live sem jogo nem filme |
| Nome do jogo, Nome do filme e Capa do filme | Automáticas | Preenchidas pelas relações |

Quando jogo e filme estão marcados na mesma live, o site mostra o jogo.

## Arquivos no computador do canal (`data/`)

| Arquivo | Conteúdo |
|---|---|
| `votos.json` | Votos, últimos votos, filas, rodadas do cinema e resgates já contados |
| `jogos.json` e `filmes.json` | Última leitura do Notion |
| `steam-cache.json`, `igdb.json` e `filmes-info.json` | Fichas de jogos e filmes já consultadas |
| `lives.json` e `lives-artes.json` | O que foi ao ar na Twitch e a arte dos jogos que não estão na lista |
| `capas-filmes/` e `capas-filmes.json` | Cópia das imagens dos filmes, porque os links do Notion valem 1 hora |
| `numeros.json` | Audiência por mês, picos das lives e números do Instagram |
| `conta.json` e `hostinger.json` | Chaves de acesso |

Cada gravação usa um arquivo temporário, trocado só no final, para não perder dados se o computador desligar. Um arquivo danificado ganha uma cópia antes de ser refeito. Para fazer backup da votação, copie a pasta `data/` para um lugar privado.

### Estrutura de `votos.json`

```jsonc
{
  "votos": { "<id do jogo>": 12 },          // votação de jogos
  "votosCinema": { "<id do filme>": 5 },    // votos dos filmes, sem meta
  "ultimos": [{ "quem": "nome", "jogoId": "…", "jogo": "…", "n": 2, "t": 1798560000000 }],
  "porPessoa": { "principal": { "<id do jogo>": { "nome": 2 } } },
  "batidas": { "principal": ["<id do jogo>"] },   // fila, na ordem em que cada jogo atingiu a meta
  "cinema": { "fila": [], "assistidos": [], "rodada": 1 },
  "vistos": ["<id do resgate>"]             // últimos 5.000, para não contar em dobro
}
```

## Arquivos na hospedagem (`api/dados/`)

| Arquivo | Origem |
|---|---|
| `estado.json` | Placar, lista de jogos e números enviados pelo servidor de votação |
| `agenda.ics` | Agenda pronta: o Notion e o que foi ao ar na Twitch |
| `lives.json` | Lives que já foram ao ar, enviadas pelo servidor de votação |
| `videos-*.json` e `playlists.json` | YouTube |
| `live.json` e `numeros-publicos.json` | Situação da live e números do canal |
| `notion.php` | Acesso de leitura da agenda |
| `manifesto.json` | Arquivos da versão instalada, para remover os que deixaram de existir |

A pasta é fechada para a internet e não é alterada pelas publicações. As imagens dos filmes ficam em `/capas-filmes/`.

## Formato do placar (`GET /api/placar.php`)

```jsonc
{
  "atualizado": 1798560000000,
  "placar": {
    "opcoes": [],         // jogos na votação
    "frequentes": [],
    "jogandoAgora": [],
    "total": 0,           // votos somados
    "ultimos": [],        // últimos votos
    "custo": 250,         // RicPoints por voto
    "aoVivo": true,       // servidor conectado à Twitch
    "cinema": { "opcoes": [], "fila": [], "assistidos": [], "rodada": 1, "custo": 250 }
  },
  "biblioteca": [],       // todos os jogos
  "numeros": {}           // Twitch e Instagram
}
```

Campos principais de cada jogo: `id`, `nome`, `status`, `tipo` (modo), `plataforma`, `frequente`, `opcao` (na votação), `votos`, `metaVotos`, `ordemMeta` (posição na fila, a partir de 0), `capa`, `capaNotion` (a coluna Capa, que vale mais que a cena do site), `capaVertical`, `fundo`, `sinopse`, `generos`, `lancamento`, `desenvolvedora`, `lojaUrl` e `lojaNome`.

## Formato da agenda (`GET /api/agenda.php`)

Calendário no padrão iCalendar, compatível com Google Agenda, iPhone, Mac e Outlook.

| Campo | Conteúdo |
|---|---|
| `DTSTART` e `DTEND` | Início e fim, em UTC. Sem fim definido, a live dura 4 horas |
| `SUMMARY` | Nome da live ou do filme |
| `CATEGORIES` | Nome do jogo |
| `X-CAPA` | Imagem do filme ou do jogo, lida só pelo site |
| `URL` | Endereço da live na Twitch |
