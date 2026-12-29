// Todos os jogos (/biblioteca): busca por nome e filtro por gênero.
import { conectar } from "./ao-vivo.js";
import { esc } from "./componentes.js";
import { mini, nomeDe, linkDe, aoMudar } from "./pecas.js";
import { estado } from "./textos-jogos.js";

const $ = id => document.getElementById(id), limpo = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
let jogos = [], genero = null;
const ano = j => String(j.lancamento || "").match(/\d{4}/)?.[0] || "";
function desenhar() {
  const q = limpo($("busca").value.trim());
  const lista = jogos.filter(j => (!q || limpo(j.nome).includes(q)) && (!genero || (j.generos || []).includes(genero))).sort((a, b) => a.nome.localeCompare(b.nome));
  $("lista").innerHTML = lista.map(j => {
    const [texto, cls] = estado(j);
    return `<li><a href="${linkDe(j)}"><span class="nome">${mini(j, "mini--peq")}<span>${nomeDe(j)}</span></span><span>${esc((j.generos || []).slice(0, 2).join(", "))}</span><span class="fim"><span>${ano(j)}</span><span class="estado estado--${cls || "nada"}">${texto}</span></span></a></li>`;
  }).join("");
  $("tabela").hidden = !lista.length;
  $("vazio").hidden = lista.length > 0 || !jogos.length;
  document.querySelectorAll("[data-genero]").forEach(b => b.setAttribute("aria-pressed", (b.dataset.genero || null) === genero));
}
$("busca").addEventListener("input", desenhar);
$("generos").addEventListener("click", e => { const b = e.target.closest("[data-genero]"); if (b) { genero = b.dataset.genero || null; desenhar(); } });
const novo = aoMudar(s => {
  jogos = s.biblioteca || [];
  const conta = {};
  jogos.forEach(j => (j.generos || []).forEach(g => { conta[g] = (conta[g] || 0) + 1; }));
  $("generos").innerHTML = `<button type="button" class="filtro" data-genero="">Todos</button>` + Object.entries(conta).sort((a, b) => b[1] - a[1]).slice(0, 11).map(([g]) => `<button type="button" class="filtro" data-genero="${esc(g)}">${esc(g)}</button>`).join("");
  desenhar();
});
conectar({ aoEstado: s => novo((s.biblioteca || []).map(j => [j.nome, j.capa, j.generos, j.lancamento, j.status, j.frequencia, j.opcao, j.ordemMeta]), s) });
