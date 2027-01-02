// Início: a agenda da semana, o jogo em andamento (ou a última campanha), a votação em resumo e os vídeos recentes.
import { conectar, ordenar, posicoes } from "./ao-vivo.js";
import { CANAL, esc } from "./componentes.js";
import { mesmoJogo } from "./agenda-dados.js";
import { videos, playlists, playlistsDoJogo, urlPlaylist, ehJogo } from "./util.js";
import { buscarAgenda, semana, semanaCurta, periodo } from "./agenda.js";
import { cartaoVideo, semVideos, cena, pintarCena, mini, nomeDe, linkDe, pontosEpisodios, pontosVotos, metaDePontos, textoVoto, aoMudar } from "./pecas.js";
import { proximasNoites, naVotacao, semanaDe, diaLongo, horaDe } from "./cineric-dados.js";

const $ = id => document.getElementById(id);
let jogos = [], listas = [], publicados = [], recentes, eventos, jogando = [], escolhido = 0;

/* com a live no ar, o botão muda de "Me siga" para "Assista" */
fetch("/api/live.php").then(r => r.json()).then(l => { if (l.aoVivo) { $("principal").textContent = "Assista à live agora"; $("principal").classList.add("no-ar"); } }).catch(() => {});

function desenharAgenda() {
  const { inicio, dias, quantas } = semana(eventos);
  $("semana").innerHTML = semanaCurta(dias, jogos);
  $("semana").classList.toggle("espera", eventos === undefined); // guarda o espaço das imagens enquanto a agenda carrega
  $("periodo").textContent = "De " + periodo(inicio);
  $("vazia").hidden = eventos === undefined || quantas > 0;
}
desenharAgenda(); // os dias aparecem na hora; as lives chegam em seguida
function desenharVideos() {
  if (recentes) $("videos").innerHTML = recentes.length ? recentes.map((v, i) => cartaoVideo(v, listas, jogos, !i)).join("") : semVideos(CANAL.youtube.gameplays);
}

/* jogo em andamento: o nome no título troca a imagem. Sem nenhum jogo longo em andamento, entra a última campanha publicada */
const episodios = j => playlistsDoJogo(listas, j.nome)[0];
function ultimaCampanha() {
  const campanhas = listas.filter(p => ehJogo(p) && p.quantos > 1).map(p => ({ p, j: jogos.find(j => !j.frequente && mesmoJogo(j.nome, p.titulo)) })).filter(x => x.j);
  for (const v of publicados) { const c = campanhas.find(x => x.p.videos?.includes(v.id)); if (c) return c.j; }
  return campanhas[0]?.j;
}
function desenharJogando() {
  const lista = [...jogando].sort((a, b) => (episodios(b)?.quantos || 0) - (episodios(a)?.quantos || 0)).slice(0, 3), j = lista[escolhido] || lista[0] || ultimaCampanha(), p = j && episodios(j);
  $("jogando").hidden = !j;
  if (!j) return;
  $("frase").innerHTML = lista.length ? "Jogando agora: " + lista.map((x, i) => (lista.length > 1 ? `<button type="button" data-i="${i}" aria-pressed="${x === j}">${nomeDe(x)}</button>` : nomeDe(x))).join(", ").replace(/, (?!.*, )/, " e ") : "Reveja a última campanha: " + nomeDe(j);
  $("cena").href = linkDe(j);
  $("cena").setAttribute("aria-label", "Conheça o jogo " + j.nome);
  if ($("cena").dataset.jogo !== j.id) { $("cena").dataset.jogo = j.id; pintarCena($("cena"), j); }
  const quantos = p && (p.quantos === 1 ? "ao primeiro episódio" : `aos ${p.quantos} episódios`);
  $("pe").innerHTML = `<div>${p ? pontosEpisodios(p.quantos) : ""}<p class="mut">${!p ? "Acompanhe a campanha ao vivo na Twitch, às 19h." : lista.length ? `Assista ${quantos} no YouTube e acompanhe os próximos ao vivo.` : `Assista ${quantos} no YouTube.`}</p></div>
    <div class="botoes">${p ? `<a class="botao botao--escuro" href="${esc(urlPlaylist(p))}" target="_blank" rel="noopener">Assista aos episódios</a>` : `<a class="botao botao--escuro" href="${CANAL.twitch}" target="_blank" rel="noopener">Assista na Twitch</a>`}<a class="botao" href="${linkDe(j)}">Conheça o jogo</a></div>`;
}
$("frase").addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) { escolhido = +b.dataset.i; desenharJogando(); } });

/* votação em resumo: os três na frente */
const desenharVotacao = aoMudar(opcoes => {
  const ordem = ordenar(opcoes.filter(j => j.ordemMeta == null)).slice(0, 3), pos = posicoes(ordem);
  $("votacao").innerHTML = ordem.map((j, i) => `<li><a class="voto" href="/votacao">${mini(j)}<p><span class="nome n">${nomeDe(j)}</span><span class="mut">${textoVoto(j, pos[i].lider)}</span></p>${pontosVotos(j.votos, j.metaVotos, "pontos--resumo")}</a></li>`).join("") || '<li><p class="linha mut">A próxima seleção de jogos sai em breve.</p></li>';
});
/* CineRic em resumo: o filme da próxima noite primeiro, depois os que estão na frente da votação */
let cinema = {}, cineric = null;
const pintarCinema = aoMudar((proxima, opcoes) => {
  const ordem = ordenar(opcoes), pos = posicoes(ordem);
  const cartoes = [...(proxima ? [[proxima.filme, `<span class="rotulo">${semanaDe(proxima.inicio)}, ${diaLongo(proxima.inicio)}, às ${horaDe(proxima.inicio)}</span>`]] : []), ...ordem.map((f, i) => [f, `<span class="mut s">${textoVoto(f, pos[i].lider)}</span>${pontosVotos(f.votos, metaDePontos(f), "pontos--resumo")}`])].slice(0, 3);
  $("cinema").hidden = !cartoes.length;
  $("filmes").innerHTML = cartoes.map(([f, pe]) => `<a class="cartao video" href="/cinema"><span class="cena">${cena(f)}</span><span class="dentro" style="gap: 2px"><span class="n">${nomeDe(f)}</span>${pe}</span></a>`).join("");
});
function desenharCinema() {
  const proxima = proximasNoites(cineric).find(n => n.filme), opcoes = naVotacao(cinema.opcoes || [], cineric).map(f => ({ ...f, semMeta: true }));
  pintarCinema([proxima, opcoes], proxima, opcoes);
}
fetch("/api/cineric.php").then(r => (r.ok ? r.json() : null)).then(d => { cineric = d; desenharCinema(); }).catch(() => {});
const jogosNovos = aoMudar(s => { jogos = s.biblioteca || []; jogando = s.jogandoAgora || []; desenharAgenda(); desenharVideos(); desenharJogando(); });
conectar({ aoEstado: s => {
  const o = s.opcoes || [];
  desenharVotacao(o.map(j => [j.id, j.votos, j.metaVotos, j.ordemMeta, j.capa]), o);
  if (s.cinema) { cinema = s.cinema; desenharCinema(); }
  if (s.custo) $("custo").textContent = s.custo;
  if (o[0]?.metaVotos) $("meta").textContent = o[0].metaVotos;
  jogosNovos([(s.biblioteca || []).map(j => [j.nome, j.capa]), (s.jogandoAgora || []).map(j => j.id)], s);
} });

buscarAgenda().then(e => { eventos = e; desenharAgenda(); });
videos("gameplays").then(l => { publicados = l; recentes = l.slice(0, 3); desenharVideos(); desenharJogando(); });
playlists().then(l => { listas = l; desenharVideos(); desenharJogando(); });
