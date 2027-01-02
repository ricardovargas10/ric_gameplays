# Operação

Configuração, uso no dia a dia, publicação e solução de problemas.

## Configuração inicial

### 1. Servidor de votação

1. Instale o [Node.js](https://nodejs.org) 22.4 ou mais novo.
2. Abra `iniciar.bat`. A janela preta fica aberta durante a live, e o painel abre em `http://localhost:3000/admin`.

### 2. Twitch

1. Em [dev.twitch.tv/console](https://dev.twitch.tv/console), registre um aplicativo com a URL de redirecionamento `http://localhost:3000/auth/callback`, categoria *Broadcaster Suite* e tipo *Confidential*.
2. Cole o *Client ID* e o *Client Secret* no painel, clique em **Salvar chaves** e depois em **Conectar com a Twitch**.
3. Em **Recompensas**, defina o custo e a meta e clique em **Criar ou atualizar recompensas**.

### 3. Notion

1. Em [notion.so/profile/integrations](https://www.notion.so/profile/integrations), crie uma integração.
2. Adicione a integração, em **Conexões**, nas bases de jogos, de filmes e na página da agenda.
3. Cole o token no painel e clique em **Salvar e sincronizar**.
4. Em **Agenda de lives**, clique em **Ligar a agenda no site**. A partir daí, a agenda funciona com o computador desligado.

### 4. Cinema (opcional)

Uma chave do [TMDB](https://www.themoviedb.org/settings/api) completa capa, sinopse e ficha dos filmes. Sem ela, valem os dados do Notion e da Wikipédia.

## Uso no dia a dia

| Para | Faça |
|---|---|
| Marcar uma live | Na agenda do Notion, clique no dia e escolha o jogo ou o filme |
| Mudar o horário | No campo Data, ligue **Incluir horário** |
| Cancelar uma live | Apague a marcação no Notion |
| Mostrar uma meta no site | Crie a meta em [incentive.gg/panel](https://incentive.gg/panel). Para o mês temático, use o mesmo nome da linha na base CineRic. O site mostra só a porcentagem |
| Colocar um jogo na votação | Marque **Na votação?** no Notion |
| Zerar um jogo | Mude o **Status** para `Zerado`. Vale mesmo se a Categoria for `Frequente` |
| Encerrar um jogo sem zerar | Mude o **Status** para `Feito` |
| Colocar um filme na disputa | Marque **Votação?** na biblioteca de filmes |
| Marcar um filme | Na Agenda de Lives, preencha a coluna Filme no dia. Ele aparece às 21h e sai da votação |
| Mudar a fase do mês temático | Na base CineRic, troque o Status da linha com Tipo "Combo" |
| Incluir um jogo de estúdio | Na Lista de jogos, marque "Parceria?" e preencha Estúdio, País e Situação da parceria. Links e textos ficam em `public/dados/parcerias.json` até existirem os campos no Notion |
| Corrigir ou zerar votos | No painel, em **Votos dos jogos** |
| Atualizar os números do Instagram | No painel, em **Números do Instagram** |
| Ativar um patrocinador | Preencha `CANAL.patrocinio` em `public/js/componentes.js` e publique uma versão |

As mudanças no Notion aparecem no site em até 3 minutos. As de jogos e filmes precisam do servidor de votação aberto.

## Prévia

`node previa.js` abre o site em `http://localhost:3100`, sem alterar o que está no ar.

| Endereço | Uso |
|---|---|
| `http://localhost:3100/agenda?exemplo` | Agenda de teste, com os casos mais comuns |
| `http://localhost:3100/?aovivo` | Simula a live no ar |
| `http://localhost:3100/?semjogo` | Mostra a Início sem jogo longo em andamento |
| `http://localhost:3100/?testeCookies` | Mostra o aviso de cookies |

## Publicar uma versão

Requisitos: Git e [GitHub CLI](https://cli.github.com) conectado (`gh auth login`).

1. Anote a mudança em "Ainda não lançado" no [CHANGELOG.md](../CHANGELOG.md).
2. Defina o número da versão conforme as regras no topo do CHANGELOG, passe as notas para ela com a data e atualize `package.json`.
3. Salve as mudanças no Git, na branch `main`.
4. Rode a publicação:

```bash
node publicar-site.js --simular        # confere tudo e não publica
node publicar-site.js                  # pergunta e publica
node publicar-site.js --voltar 2.1.2   # coloca no ar uma versão anterior
```

A publicação para antes de qualquer envio se um teste falhar, se houver mudança sem salvar ou se o número da versão estiver errado. A versão no ar pode ser conferida em [`/versao.json`](https://ricgameplays.com.br/versao.json).

O projeto usa só Release. Não existe Pre-release.

## Testes

| Comando | O que confere |
|---|---|
| `node testes/agenda.mjs` | Leitura do calendário, semanas, lives no mesmo dia, filmes e comparação de nomes de jogos |
| `node testes/versao.mjs` | Regras dos números de versão e do CHANGELOG |

## Solução de problemas

| Problema | Verifique |
|---|---|
| Placar parado | Se `iniciar.bat` está aberto e se o painel mostra a Twitch como conectada |
| Voto não contado | Se a recompensa foi criada pelo painel. Votos feitos com o programa fechado aparecem na próxima abertura |
| Live marcada não aparece | Se a data está preenchida. Aguarde 3 minutos |
| Agenda vazia | Se a integração está nas Conexões da página da agenda. Depois, clique de novo em **Ligar a agenda no site** |
| Filme sem imagem | Se a coluna **Capa** está preenchida na biblioteca de filmes |
| Jogo com capa errada | No painel, em **Capas e sinopses**, informe o ID da Steam |
| Login da Twitch expirado | No painel, clique em **Conectar com a Twitch** |
| Porta 3000 ocupada | O programa já está aberto em outra janela |
