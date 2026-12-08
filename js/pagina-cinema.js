// Cinema (/cinema): filmes da votação com capa, sinopse e placar ao vivo; últimos votos; filmes já assistidos.
import { conectar, ordenar, porcentagemMeta } from "./ao-vivo.js";
import { esc } from "./componentes.js";
import { contar, antesDeReordenar } from "./animacoes.js";
import { capaHTML, agruparVotos, textoVotos } from "./util.js";

const $ = id => document.getElementById(id);
const cartoes = new Map(); // id do filme -> elemento

function ficha(f) {
  const partes = [f.ano, f.duracao ? `${Math.floor(f.duracao / 60)}h${String(f.duracao % 60).padStart(2, "0")}` : null, (f.generos || []).slice(0, 2).join(", ")].filter(Boolean);
  return partes.join(" · ");
}

function desenharFilmes(opcoes) {
  const box = $("filmes");
  const ordem = ordenar(opcoes);
  if (!ordem.length) { box.innerHTML = `<p style="color: var(--muted)">A seleção de filmes sai em breve. Fique de olho no Discord.</p>`; cartoes.clear(); return; }
  if (!cartoes.size) box.innerHTML = "";
  const deslizar = antesDeReordenar(box);
  const ids = new Set(ordem.map(f => f.id));
  for (const [id, el] of cartoes) if (!ids.has(id)) { el.remove(); cartoes.delete(id); }
  ordem.forEach((f, i) => {
    let el = cartoes.get(f.id);
    if (!el) {
      el = document.createElement("article");
      el.className = "cartao cartao--limpo filme";
      el.innerHTML = `
        <div class="filme-capa"></div>
        <div class="filme-corpo">
          <div class="linha" style="gap: var(--e-2)"><span class="pilula pilula--destaque filme-posicao"></span><span class="pilula filme-fila" hidden>Meta batida</span></div>
          <h3 class="filme-nome"></h3>
          <p class="filme-ficha"></p>
          <p class="filme-sinopse"></p>
          <button type="button" class="filme-mais" hidden>Ler a sinopse inteira</button>
          <div class="filme-votos">
            <div class="linha voto-linha"><span class="voto-conta"><span class="n"></span> de <span class="meta"></span> votos</span><span class="voto-pct"></span></div>
            <ric-barra pct="0"></ric-barra>
          </div>
          <a class="filme-imdb" target="_blank" rel="noopener" hidden>Ver no IMDb →</a>
        </div>`;
      el.querySelector(".filme-mais").addEventListener("click", e => {
        const aberto = el.classList.toggle("filme--aberto");
        e.target.textContent = aberto ? "Mostrar menos" : "Ler a sinopse inteira";
      });
      cartoes.set(f.id, el);
    }
    const capa = el.querySelector(".filme-capa");
    if (capa.dataset.url !== (f.capa || "")) { capa.dataset.url = f.capa || ""; capa.innerHTML = capaHTML(f.capa, f.nome); }
    el.querySelector(".filme-posicao").textContent = `${i + 1}º lugar`;
    el.querySelector(".filme-fila").hidden = f.ordemMeta == null;
    el.querySelector(".filme-nome").textContent = f.nome;
    el.querySelector(".filme-ficha").textContent = ficha(f);
    const sin = el.querySelector(".filme-sinopse");
    sin.textContent = f.sinopse || "Sinopse em breve.";
    el.querySelector(".filme-mais").hidden = !f.sinopse || f.sinopse.length < 220;
    const pct = porcentagemMeta(f);
    const antes = Number(el.dataset.votos ?? f.votos);
    el.dataset.votos = f.votos;
    contar(el.querySelector(".voto-conta .n"), f.votos);
    el.querySelector(".voto-conta .meta").textContent = f.metaVotos;
    contar(el.querySelector(".voto-pct"), pct, "%");
    if (f.votos > antes) { el.classList.remove("voto-subiu"); void el.offsetWidth; el.classList.add("voto-subiu"); }
    const lider = i === 0 && f.votos > 0;
    el.classList.toggle("filme--lider", lider);
    el.classList.toggle("voto-lider", lider);
    const barra = el.querySelector("ric-barra");
    barra.setAttribute("pct", pct);
    barra.toggleAttribute("lider", lider);
    const imdb = el.querySelector(".filme-imdb");
    imdb.hidden = !f.imdbUrl;
    if (f.imdbUrl) imdb.href = f.imdbUrl;
    box.appendChild(el);
  });
  deslizar();
  if (ordem[0]?.metaVotos) document.querySelectorAll(".meta-votos").forEach(e => { e.textContent = ordem[0].metaVotos; });
}

/* últimos votos: nome, filme e quantos votos a pessoa deu */
let recentes = [], assinatura = "";
function desenharUltimos(destacar) {
  const grupos = agruparVotos(recentes).slice(0, 6);
  const a = JSON.stringify(grupos.map(g => [g.quem, g.jogoId, g.total]));
  if (!destacar && a === assinatura) return;
  assinatura = a;
  $("ultimosBox").hidden = !grupos.length;
  $("ultimos").innerHTML = grupos.map(g => `
    <span class="chip${destacar && g.quem === destacar.quem && g.jogoId === destacar.jogoId ? " chip--novo" : ""}">
      <b>${esc(g.quem)}</b><span style="color: var(--muted)">${esc(g.jogo)}</span><span class="chip-n">${textoVotos(g.total)}</span>
    </span>`).join("");
}

let assinaturaAssistidos = "";
function desenharAssistidos(lista = []) {
  $("secAssistidos").hidden = !lista.length;
  const a = JSON.stringify(lista.map(f => [f.id, f.capa]));
  if (a === assinaturaAssistidos) return;
  assinaturaAssistidos = a;
  $("assistidos").innerHTML = lista.map(f => `
    <div class="capa-jogo">
      ${capaHTML(f.capa, f.nome)}
      <strong>${esc(f.nome)}</strong>
      <span>${f.assistidoEm ? "assistido em " + new Date(f.assistidoEm + "T12:00").toLocaleDateString("pt-BR") : esc(String(f.ano || ""))}</span>
    </div>`).join("");
}

conectar({
  aoEstado: s => {
    desenharFilmes(s.opcoes || []);
    if (s.custo) document.querySelectorAll(".custo-voto").forEach(e => { e.textContent = s.custo; });
    recentes = (s.ultimos || []).slice();
    desenharUltimos();
    desenharAssistidos(s.assistidos);
  },
  aoVoto: v => {
    if (v.lista !== "cinema") return;
    recentes = [{ quem: v.quem, jogoId: v.jogoId, jogo: v.jogo, n: v.n, t: v.t }, ...recentes.filter(u => u.t !== v.t)].slice(0, 30);
    desenharUltimos(v);
  }
});
