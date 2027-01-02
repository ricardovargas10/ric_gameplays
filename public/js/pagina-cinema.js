// Cinema (/cinema): filmes na disputa, próximas sessões e o que já passou na live.
import { conectar } from "./ao-vivo.js";
import { esc } from "./componentes.js";
import { atualizadoEm } from "./util.js";
import { criarOpcoes, desenharVotos } from "./opcoes.js";
import { mini, aoMudar } from "./pecas.js";
import { mostrarMetas, ehFilme } from "./metas.js";

const $ = id => document.getElementById(id), lista = criarOpcoes($("opcoes"), "Filme");
const trocar = (cls, v) => { if (v) document.querySelectorAll(cls).forEach(e => { e.textContent = v; }); };
const linha = (f, fim) => { const tag = f.imdbUrl ? "a" : "div"; return `<li><${tag}${f.imdbUrl ? ` href="${esc(f.imdbUrl)}" target="_blank" rel="noopener"` : ""} class="linha">${mini(f)}<span class="nome n">${esc(f.nome)}</span><span class="fim">${fim}</span></${tag}></li>`; };
const desenharSessoes = aoMudar((fila, vistos) => {
  $("secFila").hidden = !fila.length;
  $("fila").innerHTML = fila.map((f, i) => linha(f, i ? `${i + 1}º da fila` : "Próxima sessão")).join("");
  $("secVistos").hidden = !vistos.length;
  $("vistos").innerHTML = vistos.map(f => linha(f, f.assistidoEm ? new Date(f.assistidoEm).toLocaleDateString("pt-BR", { day: "numeric", month: "long" }) : "")).join("");
});
/* filme novo na fila: anúncio do vencedor por 20 segundos */
let antes = null;
function anunciar(fila) {
  const novo = antes && fila.find(f => !antes.includes(f.id));
  if (novo) {
    $("vencedor").innerHTML = `<h2 class="n">${esc(novo.nome)} venceu a rodada ${novo.rodada}</h2><p>Siga na Twitch para não perder a sessão e vote no próximo filme.</p>`;
    $("vencedor").hidden = false;
    setTimeout(() => { $("vencedor").hidden = true; }, 20000);
  }
  antes = fila.map(f => f.id);
}
let filmes = [];
const redesenharMetas = mostrarMetas($("secMetas"), $("metas"), m => ehFilme(m, filmes));
conectar({
  aoEstado: s => {
    const o = s.opcoes || [], fila = s.fila || [], vistos = s.assistidos || [];
    lista.desenhar(o, "A próxima seleção de filmes sai em breve.");
    desenharVotos($("secVotos"), $("votos"), s.ultimos, o);
    desenharSessoes([fila.map(f => [f.id, f.capa]), vistos.map(f => [f.id, f.capa])], fila, vistos);
    anunciar(fila);
    filmes = [...o, ...fila, ...vistos];
    redesenharMetas();
    trocar(".meta-votos", o[0]?.metaVotos);
    trocar(".custo-voto", s.custo);
    $("atualizado").textContent = atualizadoEm(s.atualizado);
  },
  aoVoto: v => { if (v.lista === "cinema") lista.votar(v); }
});
