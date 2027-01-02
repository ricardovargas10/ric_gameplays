// Textos que mudam conforme o idioma nas páginas de parcerias. O texto fixo fica em parcerias.html e é traduzido por js/traduzir.js.
export const IDIOMA = document.documentElement.lang === "en" ? "en" : "pt";
const PT = {
  base: "/parcerias", local: "pt-BR", nome: "Parcerias",
  conteudos: n => (n === 1 ? "1 conteúdo publicado" : `${n} conteúdos publicados`), visualizacoes: n => `${n.toLocaleString("pt-BR")} visualizações`,
  conheca: "Conheça a parceria", steam: "Veja na Steam", kit: "Abra o kit de imprensa", video: "Assista ao vídeo", curtos: n => `Veja os ${n} vídeos curtos`, cortes: "Veja os cortes no Instagram",
  estudio: "Estúdio", pais: "País", jogadores: "Jogadores", lancamento: "Lançamento", publicado: "No canal", chaves: "O estúdio enviou as chaves deste jogo.",
  live: (dia, passou) => (passou ? `O Ric jogou na live de ${dia}.` : `Live em ${dia}, às 19h, com uma prévia do jogo.`),
  total: n => `${n} conteúdos publicados até agora.`, falhou: "A lista de jogos não carregou agora. Volte em alguns minutos.",
  tituloVideo: "O vídeo completo", tituloCurtos: "Vídeos curtos", textoCurtos: n => `${n} vídeos curtos publicados no YouTube, com cortes também no Instagram.`, sobre: "Sobre o jogo", naoAchou: "Esta parceria não está na lista", volte: "Veja todas as parcerias", descricao: (n, e) => `${n}, do estúdio ${e}, no canal Ric Gameplays. Veja o vídeo, os cortes e a página do jogo na Steam.`
};
const EN = {
  base: "/parcerias", local: "en-US", nome: "Partnerships",
  conteudos: n => (n === 1 ? "1 piece of content published" : `${n} pieces of content published`), visualizacoes: n => `${n.toLocaleString("en-US")} views`,
  conheca: "See the partnership", steam: "View on Steam", kit: "Open the press kit", video: "Watch the video", curtos: n => `Watch the ${n} short videos`, cortes: "Watch the clips on Instagram",
  estudio: "Studio", pais: "Country", jogadores: "Players", lancamento: "Release", publicado: "On the channel", chaves: "The studio provided the keys for this game.",
  live: (dia, passou) => (passou ? `Ric played it live on ${dia}.` : `Live on ${dia}, at 7 pm (Brasília time), with a preview build.`),
  total: n => `${n} pieces of content published so far.`, falhou: "The game list could not be loaded right now. Please try again in a few minutes.",
  tituloVideo: "The full video", tituloCurtos: "Short videos", textoCurtos: n => `${n} short videos published on YouTube, with clips on Instagram too.`, sobre: "About the game", naoAchou: "This partnership is not on the list", volte: "See all partnerships", descricao: (n, e) => `${n}, by ${e}, on the Ric Gameplays channel. Watch the video, the clips and find the game on Steam.`
};
export const T = IDIOMA === "en" ? EN : PT;
export const diaPorExtenso = iso => new Date(iso).toLocaleDateString(T.local, { timeZone: "America/Sao_Paulo", day: "numeric", month: "long", year: "numeric" });
/* frase da live: antes do dia, a data; depois, que já foi */
export const fraseDaLive = j => (j.live ? T.live(diaPorExtenso(j.live), Date.now() > +new Date(j.live) + 5 * 3600000) : "");
