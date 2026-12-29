// Página de um jogo (/jogos/<nome-do-jogo>): ficha, status no canal, servidores (Hytale), vídeos e outros jogos.
import { conectar } from "./ao-vivo.js";
import { mesmoJogo } from "./agenda-dados.js";
import { CANAL, esc, slug } from "./componentes.js";
import { capaHTML, capaJogo, statusNoCanal, pilulaStatus, servidoresHTML, videos, cartaoVideo, ordenarFrequentes, playlists, playlistsDoJogo, cartaoPlaylist, urlPlaylist, resumoPlaylist } from "./util.js";

const $ = id => document.getElementById(id);
const alvo = decodeURIComponent(location.pathname.replace(/\/+$/, "").split("/").pop() || "");
let desenhado = "";

function meta(nome, conteudo) {
  let m = document.querySelector(`meta[name="${nome}"]`);
  if (!m) { m = document.createElement("meta"); m.name = nome; document.head.append(m); }
  m.content = conteudo;
}
const data = d => {
  if (!d) return "—";
  const steam = String(d).match(/^(\d{1,2})\/([a-zç]{3})\.?\/(\d{4})$/i); // a Steam às vezes manda "5/dez./2019"
  const mes = steam ? ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"].indexOf(steam[2].toLowerCase()) : -1;
  const t = mes >= 0 ? new Date(+steam[3], mes, +steam[1]) : new Date(d);
  return isNaN(t) ? d : t.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
};

function naoAchou() {
  document.title = "Jogo não encontrado · Ric Gameplays";
  $("conteudo").innerHTML = `
    <section class="container pagina-topo">
      <h1 class="pagina-titulo">Jogo não encontrado</h1>
      <p class="lead">Confira a lista com todos os jogos do canal.</p>
      <div class="linha"><a class="botao botao--principal" href="/biblioteca">Ver todos os jogos</a><a class="botao botao--secundario" href="/jogos">Jogos do canal</a></div>
    </section>`;
}

function desenhar(j, todos) {
  const chave = JSON.stringify([j.id, j.status, j.votos, j.opcao, j.ordemMeta, j.capa, j.fundo, j.sinopse]);
  if (chave === desenhado) return;
  const primeira = !desenhado;
  desenhado = chave;

  document.title = `${j.nome} · Ric Gameplays`;
  meta("description", `${j.nome} no canal Ric Gameplays, com lives todos os dias às 19h, na Twitch e YouTube. ${statusNoCanal(j, todos)}`);

  $("fundo").outerHTML = capaHTML(j.fundo || j.capa, j.nome).replace('class="capa"', 'class="capa jogo-fundo" id="fundo"');
  const loja = $("loja");
  loja.hidden = !j.lojaUrl;
  if (j.lojaUrl) { loja.href = j.lojaUrl; loja.textContent = j.lojaNome || "Ver na loja"; }

  const pilulas = [pilulaStatus(j)].filter(Boolean).map(p => `<span class="pilula pilula--positiva">${esc(p)}</span>`)
    .concat([j.tipo, j.plataforma].filter(Boolean).map(p => `<span class="pilula">${esc(p)}</span>`));
  $("pilulas").innerHTML = pilulas.join("");
  $("nome").textContent = j.nome;
  $("sinopse").textContent = j.sinopse || "";
  $("generos").textContent = (j.generos || []).join(", ") || "—";
  $("lancamento").textContent = data(j.lancamento);
  $("desenvolvedora").textContent = j.desenvolvedora || "—";
  $("modo").textContent = j.tipo || "—";
  $("status").textContent = statusNoCanal(j, todos);
  // uma ação principal: votar, se estiver na votação; senão, assistir ao episódio mais recente (abaixo, quando os vídeos chegam)
  const naVotacao = j.opcao && j.ordemMeta == null && j.status !== "Jogando" && !j.frequente;
  if (naVotacao) { $("principal").textContent = "Votar neste jogo"; $("principal").href = CANAL.twitch; $("principal").hidden = false; }

  const hytale = slug(j.nome) === "hytale";
  $("secServidores").hidden = !hytale;
  if (hytale) $("servidores").innerHTML = servidoresHTML(true);

  // outros jogos: os frequentes e os jogos da votação, sem este
  const outros = ordenarFrequentes(todos.filter(x => x.frequente)).concat(todos.filter(x => x.opcao || x.status === "Jogando"))
    .filter((x, i, a) => x.id !== j.id && a.findIndex(y => y.id === x.id) === i).slice(0, 4);
  $("outros").innerHTML = outros.map(capaJogo).join("");

  if (primeira) {
    const termo = slug(j.nome).replace(/-/g, " ");
    Promise.all([playlists(), videos("gameplays")]).then(([listas, lista]) => {
      // cada vez que o jogo foi jogado é uma playlist, com o ano
      const dele = playlistsDoJogo(listas, j.nome);
      $("playlists").innerHTML = dele.map(p => cartaoPlaylist(p, [j])).join("");
      // o título do vídeo pode escrever o nome de outro jeito ("NOME | Horizon Forbidden West #38")
      const achados = lista.filter(v => slug(v.titulo).replace(/-/g, " ").includes(termo) || mesmoJogo((v.titulo.split("|")[1] || "").replace(/#\d+\s*$/, ""), j.nome)).slice(0, 3);
      // jogado uma vez só e com episódio recente: o botão já abre a playlist, basta mostrar os últimos episódios
      $("secPlaylists").hidden = !dele.length || (dele.length === 1 && achados.length === 3);
      $("secVideos").hidden = achados.length < 3;
      $("jogado").hidden = !dele.length;
      $("jogado").textContent = dele.map(resumoPlaylist).join(" | ");
      $("videos").innerHTML = achados.map(cartaoVideo).join("");
      if (!$("principal").hidden) return; // na votação, a ação principal é votar
      const [texto, link] = dele[0] ? [dele[0].quantos > 1 ? "Assistir desde o começo" : "Assistir ao vídeo", urlPlaylist(dele[0])]
        : achados[0] ? ["Assistir ao episódio mais recente", achados[0].url] : ["Seguir na Twitch", CANAL.twitch];
      Object.assign($("principal"), { textContent: texto, href: link, hidden: false });
    });
  }
}

conectar({
  aoEstado: s => {
    const todos = s.biblioteca || [];
    if (!todos.length) return;
    const j = todos.find(x => slug(x.nome) === alvo);
    if (!j) { if (!desenhado) { desenhado = "nada"; naoAchou(); } return; }
    desenhar(j, todos);
  }
});
