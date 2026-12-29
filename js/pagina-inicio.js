// Início: a agenda da semana, a votação do próximo jogo e mais vídeos.
// Os dados vêm de ao-vivo.js (no PC, direto do servidor de votos; no site, de /api/placar.php) e da agenda no Notion (api/agenda.php).
import { conectar, ordenar } from "./ao-vivo.js";
import { CANAL, esc } from "./componentes.js";
import { videos, atualizadoEm, playlists, cartaoVideoComPlaylist } from "./util.js";
import { desenharBarras } from "./barras.js";
import { buscarAgenda, desenharSemana, periodo, fraseProxima } from "./agenda.js";

const $ = id => document.getElementById(id);
let jogos = [];

/* ---------- Abertura: com a live no ar, o botão muda de Seguir para Assistir ---------- */
fetch("/api/live.php").then(r => r.json()).then(l => { if (l.aoVivo) $("principal").textContent = "Assistir à live"; }).catch(() => {});

/* ---------- Vídeos ---------- */
videos("gameplays").then(async lista => {
  recentes = lista.slice(0, 3); // a partir do mais novo
  desenharVideos();
  listas = await playlists();
  desenharVideos();
});
let recentes, listas = [];
function desenharVideos() {
  if (!recentes) return;
  $("videos").innerHTML = recentes.length
    ? recentes.map(v => cartaoVideoComPlaylist(v, listas, jogos)).join("")
    : `<p style="color: var(--muted)">Os vídeos não carregaram agora. <a href="${CANAL.youtube.gameplays}" target="_blank" rel="noopener">Ver no YouTube</a></p>`;
}

/* ---------- Agenda da semana ---------- */
let eventos, assinatura = "";
$("periodo").textContent = periodo(desenharSemana($("semana"), [], []).inicio) + " · "; // os dias aparecem na hora; as lives chegam em seguida
function desenharAgenda() {
  if (eventos === undefined) return;
  const { quantas } = desenharSemana($("semana"), eventos, jogos);
  $("agendaAviso").innerHTML = quantas
    ? `<a href="/agenda#adicionar">Adicionar à minha agenda</a>`
    : `As lives desta semana ainda não foram marcadas. <a href="${CANAL.whatsapp}" target="_blank" rel="noopener">Receber o aviso no WhatsApp</a>`;
  const frase = fraseProxima(eventos);
  $("proxima").hidden = !frase;
  $("proxima").innerHTML = frase;
}
buscarAgenda().then(e => { eventos = e; desenharAgenda(); });

/* ---------- Votação: os três jogos na frente; quem já bateu a meta está na fila e sai daqui ---------- */
conectar({
  aoEstado: s => {
    const frente = ordenar((s.opcoes || []).filter(j => j.ordemMeta == null)).slice(0, 3);
    desenharBarras($("votacao"), frente);
    if (frente[0]?.metaVotos) $("metaVotos").textContent = frente[0].metaVotos;
    if (s.custo) $("custoVoto").textContent = s.custo;
    // data real do placar: ele só muda com o app Votação aberto no PC
    $("atualizado").textContent = atualizadoEm(s.atualizado);
    const nova = JSON.stringify((s.biblioteca || []).map(j => [j.nome, j.capa]));
    if (nova === assinatura) return; // jogos iguais: não redesenha as capas a cada voto
    assinatura = nova;
    jogos = s.biblioteca || [];
    desenharAgenda();
    desenharVideos();
  }
});
