// Página de um jogo (/jogos/<nome-do-jogo>): cena, situação no canal, episódios, ficha e outros jogos.
import { conectar, ordenar } from "./ao-vivo.js";
import { mesmoJogo } from "./agenda-dados.js";
import { buscarAgenda, proximaDoJogo } from "./agenda.js";
import { CANAL, esc, slug } from "./componentes.js";
import { videos, playlists, playlistsDoJogo, urlPlaylist, urlUltimo, SERVIDORES_HYTALE } from "./util.js";
import { historia, situacao, estado } from "./textos-jogos.js";
import { pintarCena, nomeDe, cartaoJogo, pontosEpisodios, pontosVotos, etapas, etapaDe, textoVoto, plural, cartaoVideo, aoMudar } from "./pecas.js";

const $ = id => document.getElementById(id);
const alvo = decodeURIComponent(location.pathname.replace(/\/+$/, "").split("/").pop() || "");
let listas = [], recentes = [], eventos, jogo, todos = [];

const data = d => {
  if (!d) return "";
  const steam = String(d).match(/^(\d{1,2})\/([a-zç]{3})\.?\/(\d{4})$/i); // a Steam às vezes manda "5/dez./2019"
  const mes = steam ? ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"].indexOf(steam[2].toLowerCase()) : -1;
  const t = mes >= 0 ? new Date(+steam[3], mes, +steam[1]) : new Date(d);
  return isNaN(t) ? d : t.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
};
const botao = (txt, url, cls = "") => `<a class="botao ${cls}" href="${esc(url)}"${url.startsWith("/") ? "" : ' target="_blank" rel="noopener"'}>${txt}</a>`;

function desenhar() {
  const j = jogo, dele = playlistsDoJogo(listas, j.nome), p = dele[0], naVotacao = j.opcao && j.ordemMeta == null && j.status !== "Jogando", [rotulo, texto] = situacao(j, p, todos);
  document.title = `${j.nome} com o Ric · Ric Gameplays`;
  document.querySelector('meta[name="description"]').content = `${texto} Lives todos os dias às 19h, na Twitch e YouTube.`;
  $("nome").innerHTML = $("caminho").innerHTML = nomeDe(j);
  $("rotulo").textContent = rotulo;
  $("situacao").textContent = texto;
  $("situacao").classList.remove("vazia");
  if (!$("cena").dataset.pronta) { pintarCena($("cena"), j); $("cena").dataset.pronta = 1; }
  const disputa = ordenar(todos.filter(x => x.opcao && x.ordemMeta == null));
  $("contagem").innerHTML = naVotacao ? pontosVotos(j.votos, j.metaVotos, "pontos--resumo") + `<p class="mut">${textoVoto(j, disputa[0]?.id === j.id)}. O jogo que alcançar ${j.metaVotos} votos garante lugar nas próximas lives.</p>`
    : p ? pontosEpisodios(p.quantos) + `<p class="mut">${plural(p.quantos, "episódio publicado", "episódios publicados")}${p.ano ? " em " + p.ano : ""}</p>` : "";
  $("acoes").innerHTML = (naVotacao ? botao("Vote neste jogo", "/votacao", "botao--principal") : p ? botao(p.quantos > 1 ? "Assista ao último episódio" : "Assista ao vídeo", urlUltimo(p), "botao--principal") + (p.quantos > 1 ? botao("Assista ao primeiro episódio", urlPlaylist(p)) : "") : botao("Siga o Ric na Twitch", CANAL.twitch, "botao--principal"))
    + dele.slice(1).map(x => botao(`Assista à campanha de ${x.ano}`, urlPlaylist(x))).join("");
  $("loja").innerHTML = j.lojaUrl ? botao(esc((j.lojaNome || "Ver na loja").replace(/^Ver /, "Veja ").replace(/^Comprar /, "Compre ")), j.lojaUrl) : "";
  // próxima live marcada deste jogo e a etapa em que ele está no canal
  const quando = eventos && proximaDoJogo(eventos, j.nome), etapa = etapaDe(j);
  $("contagem").insertAdjacentHTML("afterbegin", quando ? `<p class="proxima-live"><b>Próxima live deste jogo:</b> <a class="liga" href="/agenda">${esc(quando)}</a></p>` : "");
  $("etapas").hidden = etapa < 0;
  $("etapas").innerHTML = etapas({ aqui: etapa });
  $("sinopse").textContent = historia(j);
  $("ficha").innerHTML = [["Gêneros", (j.generos || []).slice(0, 4).join(", ")], ["Lançamento", data(j.lancamento)], ["Estúdio", j.desenvolvedora], ["Modo", j.tipo]].filter(x => x[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("");
  const eps = recentes.filter(v => p?.videos?.includes(v.id) || mesmoJogo((v.titulo.split("|")[1] || "").replace(/#\d+\s*$/, ""), j.nome)).slice(0, 3);
  $("secVideos").hidden = eps.length < 3;
  $("videos").innerHTML = eps.map(v => cartaoVideo(v, [], todos)).join("");
  $("secServidores").hidden = slug(j.nome) !== "hytale";
  $("secSobre").classList.toggle("cinza", !$("secVideos").hidden || !$("secServidores").hidden); // duas faixas cinza seguidas não aparecem
  const outros = todos.filter(x => x.id !== j.id && (x.status === "Jogando" || x.opcao) && x.frequencia !== "De vez em quando").slice(0, 3);
  $("outros").innerHTML = outros.map(x => cartaoJogo(x, estado(x)[0])).join("");
}
$("servidores").innerHTML = SERVIDORES_HYTALE.map(s => `<div><p class="m">${esc(s.nome)}</p><p class="mut">${esc(s.texto)}</p></div>`).join("");

function naoAchou() {
  document.title = "Jogo não encontrado · Ric Gameplays";
  $("conteudo").innerHTML = `<section class="sec"><div class="w"><h1 class="g">Este jogo ainda não está na lista do canal</h1><p class="lead" style="margin-top: 18px">Veja todos os jogos do Ric ou peça este no Discord.</p><div class="botoes" style="margin-top: 28px">${botao("Veja todos os jogos", "/biblioteca", "botao--principal")}${botao("Peça no Discord", CANAL.discord)}</div></div></section>`;
}
const novo = aoMudar(s => {
  todos = s.biblioteca || [];
  if (!todos.length) return;
  const j = todos.find(x => slug(x.nome) === alvo);
  if (j) { jogo = j; desenhar(); } else if (!jogo) naoAchou();
});
conectar({ aoEstado: s => novo((s.biblioteca || []).map(j => [j.id, j.nome, j.status, j.votos, j.opcao, j.ordemMeta, j.capa, j.fundo, j.sinopse]), s) });
buscarAgenda().then(e => { eventos = e; if (jogo) desenhar(); });
Promise.all([playlists(), videos("gameplays")]).then(([l, v]) => { listas = l; recentes = v; if (jogo) desenhar(); });
