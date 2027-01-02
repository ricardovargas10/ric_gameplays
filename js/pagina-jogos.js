// Jogos (/jogos): os que estão em andamento e a lista do canal por situação.
import { conectar, ordenar, posicoes } from "./ao-vivo.js";
import { playlists, playlistsDoJogo, urlPlaylist, SERVIDORES_HYTALE } from "./util.js";
import { CANAL, esc } from "./componentes.js";
import { thumb, nomeDe, linkDe, cartaoJogo, pontosEpisodios, etapas, etapaDe, textoVoto, plural, aoMudar } from "./pecas.js";
import { situacao } from "./textos-jogos.js";

const $ = id => document.getElementById(id);
let estado, listas = [], grupo = { "#frequentes": "semana", "#fila": "fila", "#zerados": "zerados" }[location.hash] || null;
const eps = j => playlistsDoJogo(listas, j.nome)[0];
const episodios = j => { const p = eps(j); return p ? plural(p.quantos, "episódio no YouTube", "episódios no YouTube") : "Ao vivo na Twitch"; };

function cartaoJogando(j) {
  const p = eps(j), [, texto] = situacao(j, p);
  return `<article class="cartao"><a class="cena" href="${linkDe(j)}" aria-label="Conheça o jogo ${esc(j.nome)}">${thumb(j)}</a><div class="dentro"><h3 class="n">${nomeDe(j)}</h3><p class="mut">${esc(texto)}</p>${p ? pontosEpisodios(p.quantos) : ""}<div class="botoes"><a class="botao botao--escuro" href="${esc(p ? urlPlaylist(p) : CANAL.twitch)}" target="_blank" rel="noopener">${p ? "Assista aos episódios" : "Assista na Twitch"}</a><a class="botao" href="${linkDe(j)}">Conheça o jogo</a></div></div></article>`;
}
function desenhar() {
  if (!estado) return;
  const todos = estado.biblioteca || [], jogando = [...(estado.jogandoAgora || [])].sort((a, b) => (eps(b)?.quantos || 0) - (eps(a)?.quantos || 0));
  $("jogando").innerHTML = jogando.map(cartaoJogando).join("");
  $("jogando").style.setProperty("--cols", jogando.length > 2 ? 3 : 2);
  $("secJogando").hidden = !jogando.length;
  $("etapas").innerHTML = etapas({ todos });

  const disputa = ordenar((estado.opcoes || []).filter(j => j.status !== "Jogando")), pos = posicoes(disputa);
  const GRUPOS = {
    disputa: ["Na votação", disputa, j => textoVoto(j, pos[disputa.indexOf(j)].lider)],
    fila: ["Na fila", todos.filter(j => etapaDe(j) === 1).sort((a, b) => a.ordemMeta - b.ordemMeta), (j, i) => `${i + 1}º da fila`],
    semana: ["Toda semana", todos.filter(j => j.frequencia === "Frequente"), episodios],
    vez: ["De vez em quando", todos.filter(j => j.frequencia === "De vez em quando"), episodios],
    zerados: ["Zerados", todos.filter(j => j.status === "Zerado" && !j.frequente), j => (eps(j) ? "Campanha completa em " + plural(eps(j).quantos, "vídeo", "episódios") : "Campanha concluída")],
    pausados: ["Em pausa", todos.filter(j => j.status === "Pausado" && !j.frequente), () => "Peça a volta no Discord"]
  };
  const cheios = Object.entries(GRUPOS).filter(([, g]) => g[1].length);
  if (!cheios.length) return;
  if (!cheios.some(([k]) => k === grupo)) grupo = cheios[0][0];
  $("grupos").innerHTML = cheios.map(([k, g]) => `<button type="button" data-g="${k}" aria-pressed="${k === grupo}">${g[0]} <small>${g[1].length}</small></button>`).join("");
  const [, lista, fim] = GRUPOS[grupo];
  $("lista").innerHTML = lista.map((j, i) => cartaoJogo(j, fim(j, i))).join("");
  $("hytale").hidden = grupo !== "semana";
}
$("grupos").addEventListener("click", e => { const b = e.target.closest("[data-g]"); if (b) { grupo = b.dataset.g; desenhar(); } });
/* as etapas do topo escolhem o grupo certo da lista */
addEventListener("hashchange", () => { const g = { "#fila": "fila", "#zerados": "zerados" }[location.hash]; if (g) { grupo = g; desenhar(); $("frequentes").scrollIntoView(); } });
$("servidores").innerHTML = SERVIDORES_HYTALE.map(s => `<div><p class="m">${esc(s.nome)}</p><p class="mut">${esc(s.texto)}</p></div>`).join("");
const novo = aoMudar(s => { estado = s; desenhar(); });
conectar({ aoEstado: s => novo([(s.biblioteca || []).map(j => [j.nome, j.status, j.frequencia, j.capa]), (s.opcoes || []).map(j => [j.id, j.votos, j.ordemMeta])], s) });
playlists().then(l => { listas = l; desenhar(); });
