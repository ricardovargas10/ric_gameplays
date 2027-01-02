// Agenda: a próxima live, o calendário da semana marcada no Notion e as gravações das lives anteriores.
import { conectar } from "./ao-vivo.js";
import { CANAL } from "./componentes.js";
import { videos, gravacoes } from "./util.js";
import { buscarAgenda, semana, calendario, proximas, cartaoProxima, periodo } from "./agenda.js";
import { jogoDaGravacao } from "./agenda-dados.js";
import { aoMudar, linhaLive } from "./pecas.js";

const $ = id => document.getElementById(id);
let eventos, jogos = [], pular = 0;
function desenhar() {
  const { inicio, dias, quantas } = semana(eventos, pular), [v] = proximas(eventos, 1);
  $("semana").innerHTML = calendario(dias, jogos);
  $("periodo").textContent = periodo(inicio);
  $("vazia").hidden = eventos === undefined || quantas > 0;
  if (v) $("proxima").innerHTML = cartaoProxima(v, jogos, CANAL.twitch, eventos);
}
$("anterior").addEventListener("click", () => { pular--; desenhar(); });
$("seguinte").addEventListener("click", () => { pular++; desenhar(); });
desenhar();
const agenda = buscarAgenda();
agenda.then(e => { eventos = e; desenhar(); });
const novos = aoMudar(s => { jogos = s.biblioteca || []; desenhar(); });
conectar({ aoEstado: s => novos((s.biblioteca || []).map(j => [j.nome, j.capa]), s) });

Promise.all([videos("lives"), agenda]).then(([lista, e]) => {
  $("historico").innerHTML = gravacoes(lista).slice(0, 7).map(v => linhaLive(v, jogoDaGravacao(v, e))).join("") || '<li><p class="linha mut">As gravações não carregaram agora.</p></li>';
});
