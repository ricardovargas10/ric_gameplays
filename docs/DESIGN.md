# Design

O visual segue o **estilo suíço** em versão minimalista: grade alinhada à esquerda, muito espaço em branco, tipografia forte e cor vinda das imagens.

Os valores ficam em variáveis CSS. [`sistema.css`](../public/css/sistema.css) tem a base e o tema escuro, e [`suico.css`](../public/css/suico.css) aplica o estilo suíço sobre ela em todas as páginas, com exceção do telão e da página Links.

## Princípios

1. Título em cima e conteúdo embaixo, na largura inteira de um container de 1100px.
2. Seções alternam branco e cinza claro.
3. Um botão principal por página, em vermelho. Os demais botões são neutros.
4. O vermelho fica restrito ao botão principal, à marca e à chamada acima do título.
5. O verde indica o que é positivo: líder, meta atingida, vencedor e situação ativa.
6. Cartões brancos, com borda fina e cantos arredondados.
7. Sem degradê, brilho, efeito de vidro, sombra forte ou elemento decorativo.

## Cores

| Variável | Claro | Escuro | Uso |
|---|---|---|---|
| `--bg` | `#FFFFFF` | `#191919` | Fundo |
| `--surface-2` | `#F7F7F5` | `#232323` | Seções alternadas |
| `--border` | `#EBEBEA` | `#2F2F2F` | Bordas |
| `--text` | `#191919` | `#F2F1EF` | Texto |
| `--muted` | `#6F6B66` | `#A3A099` | Texto secundário |
| `--accent` | `#C4203C` | `#E8405C` | Botão principal, marca e chamada |
| `--positivo` | `#1A7F45` | `#3DBE74` | Líder, meta e situação ativa |
| `--positivo-soft` | `#E7F6EC` | `#13291C` | Fundo das etiquetas |
| `--pastel-lilas` | `#E9E8FD` | `#26264A` | Convite do Discord |
| `--pastel-verde` | `#E0F4E7` | `#16352A` | Convite do WhatsApp |

## Tipografia

| Uso | Fonte | Tamanho no computador |
|---|---|---|
| Título da Início | Bebas Neue | 80px |
| Título de página | Bebas Neue | 72px |
| Título de seção | Bebas Neue | 44px |
| Título de cartão | Inter 600 | 21px |
| Texto de abertura | Inter | 19px |
| Texto | Inter | 16px |
| Apoio e legendas | Inter | 13px e 14px |

As fontes são servidas pelo próprio site. Títulos usam altura de linha 0,95, e o espaçamento entre letras é o padrão de cada fonte.

## Grade e espaços

- Container de 1100px, com 24px entre colunas e margem de 20px no celular.
- Seções com 72px de respiro em cima e embaixo.
- Escala de espaços: 4, 8, 12, 16, 22, 32, 44, 72px (`--e-1` a `--e-8`).
- Pontos de adaptação: 1000px, 860px e 520px. No celular, a semana e a tabela de jogos passam a listas verticais.
- Área de toque com pelo menos 44px.

## Componentes

| Componente | Características |
|---|---|
| Botão | 52px de altura (46px no tamanho pequeno). No mouse, a borda ou o fundo escurece |
| Cartão | Fundo branco, borda de 1px e canto de 14px a 22px |
| Capa | Proporção 16:9, canto de 16px e nome do jogo no lugar da imagem que não carrega |
| Aba e etiqueta | Formato de pílula. Etiqueta de situação em verde claro |
| Dia da agenda | Dia da semana, número em Bebas Neue, capa, nome e hora. O dia atual tem borda escura |
| Barra de votação | Nome, votos, porcentagem da meta e posição |
| Convites | Discord em lilás pastel e WhatsApp em verde pastel |

## Imagens

- Jogos e filmes usam imagem 16:9 do jogo ou de uma cena do filme, sem texto e sem pôster vertical.
- Fotos do canal em WebP. Ícones e marcas em SVG.
- Imagens fora da tela carregam sob demanda.

## Movimento

Blocos aparecem com uma entrada curta ao rolar, os números da votação contam até o valor novo e as posições deslizam quando a ordem muda. Quem ativou "reduzir movimento" no sistema vê a página parada.

## Acessibilidade

- Foco visível no teclado em todos os elementos interativos.
- Página atual do menu e filtros ativos informados aos leitores de tela.
- Ícones com função têm nome acessível, e imagens decorativas são ignoradas.
- Tema claro por padrão, com tema escuro opcional.

## Textos

- Português do Brasil, frases diretas e tom profissional.
- "Jogos" para o conteúdo das lives. "Filmes e séries" só para o cinema e o Cinefy.
- "RicPoints" para os pontos do canal.
- "Entre para a nossa comunidade" para o Discord.
- Patrocínio sempre identificado com o selo.
