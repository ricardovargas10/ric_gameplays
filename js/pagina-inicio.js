// Início: o jogo em andamento, a agenda da semana, a votação em resumo e os vídeos recentes.
import { conectar, ordenar, posicoes } from "./ao-vivo.js";
import { CANAL, esc } from "./componentes.js";
import { videos, playlists, playlistsDoJogo, urlPlaylist } from "./util.js";
import { buscarAgenda, semana, tira, proximas, listaProximas } from "./agenda.js";
import { cartaoVideo, semVideos, cena, mini, nomeDe, linkDe, pontosEpisodios, pontosVotos, textoVoto, aoMudar } from "./pecas.js";

const $ = id => document.getElementById(id);
let jogos = [], listas = [], recentes, eventos, jogando = [], escolhido = 0;

/* com a live no ar, o botão muda de "Me siga" para "Assista" */
fetch("/api/live.php").then(r => r.json()).then(l => { if (l.aoVivo) $("principal").textContent = "Assista à live agora"; }).catch(() => {});

function desenharAgenda() {
  $("semana").innerHTML = tira(semana(eventos).dias);
  if (eventos === undefined) return;
  const lives = proximas(eventos, 4);
  $("proximas").innerHTML = lives.length ? listaProximas(lives, jogos) : '<li><p class="mut" style="padding: 14px 0">As próximas lives serão marcadas em breve. Me siga na Twitch para receber o aviso.</p></li>';
}
desenharAgenda(); // os dias aparecem na hora; as lives chegam em seguida
function desenharVideos() {
  if (recentes) $("videos").innerHTML = recentes.length ? recentes.map((v, i) => cartaoVideo(v, listas, jogos, !i)).join("") : semVideos(CANAL.youtube.gameplays);
}

/* jogando agora: as abas trocam o jogo; um ponto por episódio */
const episodios = j => playlistsDoJogo(listas, j.nome)[0];
function desenharJogando() {
  $("jogando").hidden = !jogando.length;
  if (!jogando.length) return;
  const lista = [...jogando].sort((a, b) => (episodios(b)?.quantos || 0) - (episodios(a)?.quantos || 0)).slice(0, 3), j = lista[escolhido] || lista[0], p = episodios(j);
  $("cena").href = linkDe(j);
  $("cena").setAttribute("aria-label", "Conheça o jogo " + j.nome);
  $("cena").innerHTML = cena(j);
  $("abas").hidden = lista.length < 2;
  $("abas").innerHTML = lista.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${x === j}">${nomeDe(x)}</button>`).join("");
  $("jogoNome").innerHTML = nomeDe(j);
  $("jogoTexto").textContent = p ? `Assista ${p.quantos === 1 ? "ao primeiro episódio" : `aos ${p.quantos} episódios`} no YouTube e acompanhe os próximos ao vivo.` : "Acompanhe a campanha ao vivo na Twitch, às 19h.";
  $("jogoPontos").innerHTML = p ? pontosEpisodios(p.quantos) : "";
  $("jogoBotoes").innerHTML = (p ? `<a class="botao botao--escuro" href="${esc(urlPlaylist(p))}" target="_blank" rel="noopener">Assista aos episódios</a>` : `<a class="botao botao--escuro" href="${CANAL.twitch}" target="_blank" rel="noopener">Assista na Twitch</a>`) + `<a class="botao" href="${linkDe(j)}">Conheça o jogo</a>`;
}
$("abas").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) { escolhido = +b.dataset.i; desenharJogando(); } });

/* votações em resumo: os três na frente de cada uma */
const resumoVotacao = (id, url, vazio) => aoMudar(opcoes => {
  const ordem = ordenar(opcoes.filter(j => j.ordemMeta == null)).slice(0, 3), pos = posicoes(ordem);
  $(id).innerHTML = ordem.map((j, i) => `<li><a class="voto" href="${url}">${mini(j)}<p><span class="nome m">${nomeDe(j)}</span><span class="mut s">${textoVoto(j, pos[i].lider)}</span></p>${pontosVotos(j.votos, j.metaVotos, "pontos--resumo")}</a></li>`).join("") || `<li><p class="linha mut">${vazio}</p></li>`;
});
const desenharVotacao = resumoVotacao("votacao", "/votacao", "A próxima seleção de jogos sai em breve."), desenharFilmes = resumoVotacao("votacaoFilmes", "/cinema", "A próxima seleção de filmes sai em breve.");
const chave = l => l.map(j => [j.id, j.votos, j.metaVotos, j.ordemMeta, j.capa]);
const jogosNovos = aoMudar(s => { jogos = s.biblioteca || []; jogando = s.jogandoAgora || []; desenharAgenda(); desenharVideos(); desenharJogando(); });
conectar({ aoEstado: s => {
  const o = s.opcoes || [];
  desenharVotacao(chave(o), o);
  if (s.cinema) desenharFilmes(chave(s.cinema.opcoes || []), s.cinema.opcoes || []);
  if (s.custo) $("custo").textContent = s.custo;
  jogosNovos([(s.biblioteca || []).map(j => [j.nome, j.capa]), (s.jogandoAgora || []).map(j => j.id)], s);
} });

buscarAgenda().then(e => { eventos = e; desenharAgenda(); });
videos("gameplays").then(l => { recentes = l.slice(0, 3); desenharVideos(); });
playlists().then(l => { listas = l; desenharVideos(); desenharJogando(); });
