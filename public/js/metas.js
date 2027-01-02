// Metas do incentive.gg (api/metas.php). O Ric cria e edita as metas lá; o site mostra só a porcentagem, sem valores, e leva para a meta.
import { esc } from "./componentes.js";
import { pontosVotos, aoMudar } from "./pecas.js";

export const buscarMetas = () => fetch("/api/metas.php").then(r => (r.ok ? r.json() : [])).catch(() => []);
const nomeDaMeta = m => m.nome.replace(/^\s*(filme|série)\s*:\s*/i, "");

/* quarenta pontos: cada um vale 2,5% da meta */
function cartao(m) {
  const parte = Math.min(m.atual / m.alvo, 1), pronta = parte === 1, nome = esc(nomeDaMeta(m)), url = `href="${esc(m.url)}" target="_blank" rel="noopener"`;
  return `<article class="opcao">
    <a class="cena" ${url} aria-label="Veja a meta ${nome}"><span class="so-nome l">${nome}</span>${m.imagem ? `<img src="${esc(m.imagem)}" alt="" loading="lazy">` : ""}</a>
    <div class="opcao-texto">
      <div class="opcao-nome"><h3 class="n">${nome}</h3></div>
      ${m.texto && m.texto !== m.nome ? `<p>${esc(m.texto)}</p>` : ""}
      <div class="placar"><p><span class="quantos">${pronta ? "Meta completa" : Math.floor(parte * 100) + "% da meta"}</span></p>${pontosVotos(Math.floor(parte * 40), 40, "pontos--resumo")}</div>
      <div class="botoes"><a class="botao${pronta ? "" : " botao--escuro"}" ${url}>${pronta ? "Veja a meta" : "Apoie esta meta"}</a></div>
    </div></article>`;
}

/* desenha em "box" e mostra "sec" só quando há meta; confere de novo a cada minuto */
export function mostrarMetas(sec, box) {
  const pintar = aoMudar(lista => { sec.hidden = !lista.length; box.innerHTML = lista.map(cartao).join(""); });
  const buscar = () => buscarMetas().then(l => {
    const pronta = m => m.atual >= m.alvo, ordem = [...l.filter(m => !pronta(m)), ...l.filter(pronta)];
    pintar(ordem, ordem);
  });
  buscar();
  setInterval(buscar, 60000);
}
