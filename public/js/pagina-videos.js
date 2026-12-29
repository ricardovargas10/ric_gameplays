// Vídeos (/videos): o mais recente em destaque, as campanhas por jogo, as lives completas e os vlogs.
import { conectar } from "./ao-vivo.js";
import { mesmoJogo, jogoDaGravacao } from "./agenda-dados.js";
import { buscarAgenda } from "./agenda.js";
import { CANAL } from "./componentes.js";
import { videos, playlists, gravacoes, ehJogo } from "./util.js";
import { cartaoVideo, cartaoCampanha, etiquetaJogo, semVideos, linhaLive, aoMudar } from "./pecas.js";

const $ = id => document.getElementById(id);
let recentes = [], listas = [], jogos = [];
function desenhar() {
  if (recentes.length) $("gameplays").innerHTML = recentes.slice(0, 3).map((v, i) => cartaoVideo(v, listas, jogos, !i)).join("");
  // campanhas com mais de um episódio em imagem; os jogos com um vídeo só ficam em etiquetas
  const jogoDe = p => jogos.find(x => mesmoJogo(x.nome, p.titulo)), todas = listas.filter(ehJogo).sort((a, b) => b.quantos - a.quantos), curtas = todas.filter(p => p.quantos === 1);
  $("campanhas").innerHTML = todas.filter(p => p.quantos > 1).map(p => cartaoCampanha(p, jogoDe(p))).join("");
  $("avulsos").innerHTML = curtas.map(p => etiquetaJogo(p, jogoDe(p))).join("");
  $("secAvulsos").hidden = !curtas.length;
  $("secCampanhas").hidden = !listas.length;
}
videos("gameplays").then(l => { recentes = l; if (!l.length) $("gameplays").innerHTML = semVideos(CANAL.youtube.gameplays); desenhar(); });
playlists().then(l => { listas = l; desenhar(); });
const novo = aoMudar(s => { jogos = s.biblioteca || []; desenhar(); });
conectar({ aoEstado: s => novo((s.biblioteca || []).map(j => [j.nome, j.capa]), s) });
Promise.all([videos("lives"), buscarAgenda()]).then(([l, e]) => { $("lives").innerHTML = gravacoes(l).slice(0, 7).map(v => linhaLive(v, jogoDaGravacao(v, e))).join("") || `<li>${semVideos(CANAL.youtube.lives)}</li>`; });
videos("vlogs").then(l => { $("vlogs").innerHTML = l.slice(0, 2).map(v => cartaoVideo(v)).join("") || semVideos(CANAL.youtube.vlogs); });
