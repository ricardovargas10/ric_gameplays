// Parcerias (/parcerias): um cartão por jogo marcado com "Parceria?" no Notion.
import { esc } from "./componentes.js";
import { buscarParcerias, SITUACAO, srcs } from "./parcerias-dados.js";
import { T, IDIOMA, fraseDaLive } from "./textos-parcerias.js";

const caixa = document.getElementById("jogos-parceiros"), total = document.getElementById("total");
const bandeira = j => (j.codigo ? `<img class="bandeira bandeira--peq" src="/img/bandeiras/${j.codigo}.svg" alt="" width="20" height="20" loading="lazy">` : "");
buscarParcerias(IDIOMA).then(jogos => {
  caixa.innerHTML = jogos.map(j => `<a class="cartao parceiro-cartao" href="${T.base}/${j.slug}"><span class="cena">${j.capa ? `<img src="${esc(j.capa)}"${srcs(j.capa, "(max-width: 720px) 60vw, 620px")} alt="" loading="lazy">` : `<span class="so-nome l">${esc(j.nome)}</span>`}</span>
    <span class="dentro"><span class="rotulo">${SITUACAO[IDIOMA][j.situacao] || ""}</span><span class="n">${esc(j.nome)}</span><span class="de-onde">${bandeira(j)}${esc([j.estudio, j.pais].filter(Boolean).join(", "))}</span>${j.texto ? `<span>${esc(j.texto)}</span>` : ""}<span class="mut s">${esc(j.publicados ? T.conteudos(j.publicados) : fraseDaLive(j))}</span><span class="botao botao--peq">${T.conheca}</span></span></a>`).join("");
  const n = jogos.reduce((s, j) => s + j.publicados, 0);
  total.hidden = !n;
  total.textContent = T.total(n);
}).catch(() => { caixa.innerHTML = `<p class="lead">${T.falhou}</p>`; });
