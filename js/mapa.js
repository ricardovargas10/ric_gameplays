// Mapa das parcerias (página Anuncie): mundo em pontos (img/mapa.svg, feito com dados do Natural Earth), países com parceria em vermelho.
// Clicar em um país aproxima o mapa e abre o cartão com o jogo. País novo no Notion aparece sozinho.
import { esc } from "./componentes.js";
import { buscarParcerias, idVideo, SITUACAO } from "./parcerias-dados.js";
import { IDIOMA } from "./textos-parcerias.js";

const LARGO = 1000, ALTO = 466, calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fora = 'target="_blank" rel="noopener"';
const bandeira = c => `<img class="bandeira" src="/img/bandeiras/${c}.svg" alt="" width="28" height="28">`;

function jogo(j) {
  const v = idVideo(j.video), link = (t, u) => (u ? `<a class="botao botao--peq" href="${esc(u)}" ${fora}>${t}</a>` : "");
  return `<article><div class="cena">${v ? `<button type="button" class="ver-video" data-v="${v}" aria-label="Assista ao vídeo de ${esc(j.nome)}"><img src="${esc(j.capa || `https://i.ytimg.com/vi/${v}/hqdefault.jpg`)}" alt=""><span class="toca toca--menor"></span></button>` : j.capa ? `<img src="${esc(j.capa)}" alt="">` : `<span class="so-nome n">${esc(j.nome)}</span>`}</div>
    <h3 class="n">${esc(j.nome)}</h3><p class="mut s">${esc([j.estudio, j.cidade].filter(Boolean).join(", "))}${SITUACAO[IDIOMA][j.situacao] ? ` · ${SITUACAO[IDIOMA][j.situacao]}` : ""}</p>
    ${j.texto ? `<p>${esc(j.texto)}</p>` : ""}${j.publicados ? `<p class="m">${j.publicados} ${j.publicados === 1 ? "conteúdo publicado" : "conteúdos publicados"}</p>` : ""}${j.visualizacoes ? `<p class="m">${j.visualizacoes.toLocaleString("pt-BR")} visualizações</p>` : ""}
    <div class="botoes">${link("Veja na Steam", j.steam)}${link("Assista no YouTube", j.video)}${link("Veja os cortes", j.corte)}<a class="botao botao--peq" href="/parcerias/${j.slug}">Conheça a parceria</a></div></article>`;
}

export async function mapa(sec) {
  const $ = s => sec.querySelector(s);
  const [jogos, svg] = await Promise.all([buscarParcerias(IDIOMA), fetch("/img/mapa.svg").then(r => r.text())]);
  const paises = new Map();
  for (const j of jogos) if (j.codigo) paises.set(j.codigo, [...(paises.get(j.codigo) || []), j]);
  if (!paises.size) return;
  sec.hidden = false;
  $("h2").textContent = paises.size === 1 ? "Estúdios de 1 país já mandaram jogos para o canal" : `Estúdios de ${paises.size} países já mandaram jogos para o canal`;

  const palco = $(".mapa-palco"), camada = $(".mapa-marcas"), cartao = $(".mapa-cartao"), caixa = $(".mapa");
  palco.innerHTML = svg;
  const mundo = palco.firstElementChild, casa = mundo.dataset.poa.split(" ").map(Number), lugares = [];
  mundo.setAttribute("aria-hidden", "true");
  for (const [c, lista] of paises) {
    const terra = mundo.querySelector("#" + c);
    if (!terra) continue;
    terra.classList.add("parceiro");
    const [x, y] = terra.dataset.c.split(" ").map(Number), meio = (casa[0] + x) / 2, alto = Math.min(casa[1], y) - Math.abs(x - casa[0]) * .16;
    mundo.insertAdjacentHTML("beforeend", `<path class="rota" pathLength="1" d="M${casa} Q${meio} ${alto} ${x} ${y}"/>`);
    const criar = cls => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.dataset.pais = c; b.setAttribute("aria-expanded", "false"); b.innerHTML = `${bandeira(c)}<span>${esc(lista[0].pais)}</span>`; return b; };
    const marca = criar("marca-pais"), nome = criar("botao");
    marca.setAttribute("aria-label", `${lista[0].pais}: ${lista.map(j => j.nome).join(", ")}`);
    camada.append(marca);
    $(".mapa-paises").append(nome);
    lugares.push({ c, x, y, el: marca });
  }
  camada.insertAdjacentHTML("beforeend", '<span class="marca-casa"><i></i>Porto Alegre</span>');
  lugares.push({ x: casa[0], y: casa[1], el: camada.lastElementChild });

  /* aproximar: o desenho cresce e as marcas só mudam de lugar, sempre do mesmo tamanho */
  let aberto = null;
  function posicionar() {
    const L = caixa.clientWidth, k0 = L / LARGO, alvo = lugares.find(l => l.c === aberto), lado = getComputedStyle(cartao).position === "absolute", k = alvo ? 2.5 : 1;
    const limite = (v, tam) => Math.min(0, Math.max(tam * (1 - k), v));
    const tx = alvo ? limite(L * (lado ? .32 : .5) - alvo.x * k0 * k, L) : 0, ty = alvo ? limite(ALTO * k0 * .5 - alvo.y * k0 * k, ALTO * k0) : 0;
    palco.style.transform = `translate(${tx}px, ${ty}px) scale(${k})`;
    for (const l of lugares) l.el.style.transform = `translate(${l.x * k0 * k + tx}px, ${l.y * k0 * k + ty}px)`;
    caixa.classList.toggle("perto", !!alvo);
  }
  function abrir(c, foco) {
    const antes = aberto;
    aberto = c === aberto ? null : c;
    sec.querySelectorAll("[data-pais]").forEach(b => b.setAttribute("aria-expanded", String(b.dataset.pais === aberto)));
    cartao.hidden = !aberto;
    if (aberto) {
      const lista = paises.get(aberto);
      cartao.innerHTML = `<div class="mapa-topo">${bandeira(aberto)}<b>${esc(lista[0].pais)}</b><button type="button" class="redondo" aria-label="Feche o cartão"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>${lista.map(jogo).join("")}`;
      cartao.scrollTop = 0;
      if (foco) cartao.focus({ preventScroll: true });
    } else if (foco) [...sec.querySelectorAll(`[data-pais="${antes}"]`)].find(b => b.offsetParent)?.focus({ preventScroll: true });
    posicionar();
  }
  sec.addEventListener("click", e => {
    const p = e.target.closest("[data-pais]"), v = e.target.closest(".ver-video");
    if (p) abrir(p.dataset.pais, true);
    else if (e.target.closest(".mapa-topo button")) abrir(aberto, true);
    else if (v) v.outerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v.dataset.v}?autoplay=1" title="${esc(v.getAttribute("aria-label"))}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
  });
  sec.addEventListener("keydown", e => { if (e.key === "Escape" && aberto) abrir(aberto, true); });
  new ResizeObserver(posicionar).observe(caixa);
  posicionar();
  /* as linhas saem de Porto Alegre uma vez só, quando o mapa aparece */
  const desenhar = () => caixa.classList.add("ligado");
  if (calmo) desenhar(); else new IntersectionObserver((l, o) => { if (l.some(x => x.isIntersecting)) { o.disconnect(); desenhar(); } }, { threshold: .35 }).observe(caixa);
}
