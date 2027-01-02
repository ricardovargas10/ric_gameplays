// Metas do incentive.gg (api/metas.php). O Ric cria e edita as metas lá; o site só mostra quanto já entrou e leva para a meta.
import { esc } from "./componentes.js";
import { mesmoJogo } from "./agenda-dados.js";
import { pontosVotos, aoMudar } from "./pecas.js";

const reais = c => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 });
const nomeDaMeta = m => m.nome.replace(/^\s*(filme|série)\s*:\s*/i, "");

/* meta de filme: o nome começa com "Filme:" (ou "Série:"), ou é de um filme que está no site */
export const ehFilme = (m, filmes) => /^\s*(filme|série)\s*:/i.test(m.nome) || filmes.some(f => mesmoJogo(f.nome, m.nome));

/* quarenta pontos: cada um vale 2,5% da meta */
function cartao(m) {
  const parte = Math.min(m.atual / m.alvo, 1), pronta = parte === 1, nome = esc(nomeDaMeta(m)), url = `href="${esc(m.url)}" target="_blank" rel="noopener"`;
  return `<article class="opcao">
    <a class="cena" ${url} aria-label="Veja a meta ${nome}"><span class="so-nome l">${nome}</span>${m.imagem ? `<img src="${esc(m.imagem)}" alt="" loading="lazy">` : ""}</a>
    <div class="opcao-texto">
      <div class="opcao-nome"><h3 class="n">${nome}</h3></div>
      ${m.texto && m.texto !== m.nome ? `<p>${esc(m.texto)}</p>` : ""}
      <div class="placar"><p><span class="quantos">${reais(m.atual)} <span class="mut" style="font-weight: 400">de ${reais(m.alvo)}</span></span><span class="mut s">${pronta ? "Meta completa" : Math.floor(parte * 100) + "%"}</span></p>${pontosVotos(Math.floor(parte * 40), 40, "pontos--resumo")}</div>
      <div class="botoes"><a class="botao${pronta ? "" : " botao--escuro"}" ${url}>${pronta ? "Veja a meta" : "Apoie esta meta"}</a></div>
    </div></article>`;
}

/* desenha em "box" e mostra "sec" só quando há meta; confere de novo a cada minuto.
   filtro: escolhe quais metas aparecem. Devolve a função que redesenha quando o filtro muda. */
export function mostrarMetas(sec, box, filtro = () => true) {
  let todas = [];
  const pintar = aoMudar(lista => { sec.hidden = !lista.length; box.innerHTML = lista.map(cartao).join(""); });
  const desenhar = () => {
    const lista = todas.filter(filtro), pronta = m => m.atual >= m.alvo;
    const ordem = [...lista.filter(m => !pronta(m)), ...lista.filter(pronta)];
    pintar(ordem, ordem);
  };
  const buscar = () => fetch("/api/metas.php").then(r => r.json()).then(l => { todas = l; desenhar(); }).catch(() => {});
  buscar();
  setInterval(buscar, 60000);
  return desenhar;
}
