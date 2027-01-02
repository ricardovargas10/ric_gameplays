# Design

O visual se chama **texto e ponto**. A moeda do canal são os RicPoints, então o ponto é a marca do site: cada ponto é um voto, um episódio ou um dia com live. A base vem do design suíço, com grade fixa, texto alinhado à esquerda, linhas finas e cor vinda das imagens.

Tudo fica em [`ponto.css`](../public/css/ponto.css), usado em todas as páginas. O telão tem estilo próprio, em [`sistema.css`](../public/css/sistema.css).

## Princípios

1. Uma grade só: três colunas com o mesmo vão. Cada bloco ocupa um terço, dois terços ou três partes iguais.
2. Seções alternam branco e cinza claro.
3. Um botão vermelho por página. Os demais são pretos ou só com contorno.
4. O vermelho fica restrito ao botão principal, à marca e aos pontos.
5. Listas usam linhas, sem caixa. Caixa só para comparar opções de voto e para os convites.
6. Todas as opções de uma votação têm o mesmo tamanho e as mesmas informações.
7. Sem degradê, brilho, efeito de vidro, sombra ou elemento decorativo.

## Cores

| Variável | Claro | Escuro | Uso |
|---|---|---|---|
| `--bg` | `#FFFFFF` | `#111111` | Fundo |
| `--faixa` | `#F5F5F2` | `#181817` | Seções alternadas e rodapé |
| `--card` | `#FFFFFF` | `#1E1E1D` | Opções de voto e botões com contorno |
| `--ink` | `#111111` | `#F4F3F1` | Texto e botão preto |
| `--mut` | `#5F5C57` | `#B0ACA5` | Texto secundário |
| `--line` | `#E2E0DB` | `#30302D` | Linhas |
| `--vazio` | `#DAD7D1` | `#3A3936` | Ponto sem voto |
| `--red` | `#C4203C` | `#E8405C` | Botão principal e pontos |
| `--lilas` | `#E9E8FD` | `#25254A` | Convite do Discord |
| `--verde` | `#DFF4E6` | `#15352A` | Convite do WhatsApp |
| `--amarelo` | `#FBF0D2` | `#3A3118` | Convite do Cinefy |

## Tipografia

Uma fonte, **Inter Tight**, nos pesos 400, 500 e 600, servida pelo próprio site.

| Variável | Uso | Tamanho, do celular ao computador |
|---|---|---|
| `--xl` | Abertura da Início | 36px a 74px |
| `--g` | Título de página | 32px a 54px |
| `--l` | Título de seção | 25px a 36px |
| `--n` | Nome em cartão e lista | 19px a 21px |
| `--m` | Texto | 17px |
| `--s` | Apoio e legendas | 15px |

## Grade e espaços

- Container de 1280px, com 24px entre as colunas.
- Seções com 56px a 92px de respiro em cima e embaixo (`--vao`).
- Cantos de 20px em imagens e cartões e de 12px em miniaturas. Botões e abas em pílula.
- Pontos de adaptação: 1080px, 980px e 720px.

## Componentes

| Componente | Características |
|---|---|
| Botão | 46px de altura, em pílula, com verbo no imperativo |
| Opção de voto | Imagem 16:9, nome, resumo, um ponto por voto e botões. No celular, a imagem fica ao lado do nome |
| Etapas | Na votação, na fila, jogando e zerado, com a quantidade ou com a etapa do jogo em destaque |
| Pontos de episódio | Um ponto por episódio. O mais novo fica em vermelho |
| Calendário | Sete colunas com imagem, nome e hora. No celular, lista só com os dias marcados |
| Vídeo | Imagem, título e a playlist com o ano |
| Convites | Discord em lilás, WhatsApp em verde e Cinefy em amarelo |

## Imagens

- Jogos e filmes usam imagem 16:9 do jogo ou de uma cena do filme, sem pôster vertical.
- Cada jogo tem uma imagem só, usada no site inteiro: a arte oficial de divulgação, que faz reconhecer o jogo na hora. Captura de tela genérica não serve. Ela mora em `public/img/jogos/` em dois tamanhos: `nome.webp` (até 1600 px) e `nome-p.webp` (640 px), em 16:9. A lista fica em `public/js/pecas.js`.
- Jogo novo entra sozinho com a primeira cena da Steam. Para escolher outra, preencha a coluna **Capa** no Notion.
- Imagens fora da tela carregam sob demanda. Quando uma não carrega, o nome aparece no lugar.

## Movimento

Blocos aparecem com uma entrada curta ao rolar, o voto novo mostra o nome de quem votou e as opções deslizam quando a ordem muda. Quem ativou "reduzir movimento" no sistema vê a página parada.

## Acessibilidade

- Foco visível no teclado em todos os elementos interativos.
- Página atual do menu, abas e filtros ativos informados aos leitores de tela.
- Todo dado mostrado em pontos aparece também em texto.
- Tema claro por padrão, com tema escuro opcional.

## Textos

- Português do Brasil, frases diretas e tom profissional.
- Título diz o objetivo da página. Botão diz a ação completa.
- "Jogos" para o conteúdo das lives. "Filmes e séries" só para o cinema e o Cinefy.
- "RicPoints" para os pontos do canal.
- "Entre para a nossa comunidade" para o Discord.
- Patrocínio sempre identificado com o selo.
