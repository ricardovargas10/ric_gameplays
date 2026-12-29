// Agenda: semana da agenda no Notion e gravações das lives anteriores.
import { esc } from "./componentes.js";
import { conectar } from "./ao-vivo.js";
import { videos, gravacoes } from "./util.js";
import { buscarAgenda, desenharSemana, periodo } from "./agenda.js";

const $ = id => document.getElementById(id);
let eventos, jogos = [], pular = 0, assinatura = "";

function desenhar() {
  if (eventos === undefined) return;
  const { inicio, quantas } = desenharSemana($("semana"), eventos, jogos, pular);
  $("periodo").textContent = periodo(inicio);
  $("semanaAviso").hidden = quantas > 0 || pular < 0;
}
$("anterior").addEventListener("click", () => { pular--; desenhar(); });
$("seguinte").addEventListener("click", () => { pular++; desenhar(); });

const abrir = () => { if (location.hash === "#adicionar") $("adicionar").open = true; };
addEventListener("hashchange", abrir);
abrir();

$("periodo").textContent = periodo(desenharSemana($("semana"), [], []).inicio); // os dias aparecem na hora; as lives chegam em seguida
buscarAgenda().then(e => { eventos = e; desenhar(); });
// as capas dos jogos vêm da biblioteca do canal; só redesenha quando ela muda
conectar({ aoEstado: s => {
  const nova = JSON.stringify((s.biblioteca || []).map(j => [j.nome, j.capa]));
  if (nova === assinatura) return;
  assinatura = nova; jogos = s.biblioteca || []; desenhar();
} });

videos("lives").then(lista => {
  const inteiras = gravacoes(lista);
  $("historico").innerHTML = inteiras.length ? inteiras.slice(0, 6).map(v => `
    <a href="${esc(v.url)}" target="_blank" rel="noopener">
      <time datetime="${esc(v.data)}">${new Date(v.data).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "short" }).replace(".", "")}</time>
      <span class="capa"><img src="${esc(v.thumb)}" alt="" loading="lazy"></span>
      <strong>${esc(v.titulo)}</strong>
      <span class="historico-acao">Assistir →</span>
    </a>`).join("") : `<p class="semana-vazia">As gravações não carregaram agora. <a href="https://youtube.com/@ric_lives" target="_blank" rel="noopener">Ver no YouTube</a></p>`;
});
