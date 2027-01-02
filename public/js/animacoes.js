/* Animações do site inteiro. Carregado por componentes.js, então vale em todas as páginas.
   - Revelar ao rolar: blocos aparecem subindo, um depois do outro nas grades.
   - Números contando até o valor novo (votos e porcentagens).
   - Topo ganha sombra quando a página rola.
   - Imagens aparecem com fade quando terminam de carregar.
   - Listas que mudam de ordem deslizam para a posição nova (votação).
   - Votos, episódios e dias de live acendem um por um quando aparecem na tela.
   - A imagem do jogo clicado cresce até a página dele, e a marca do menu desliza de uma página para a outra (css: @view-transition).
   - As páginas começam a abrir quando o mouse ou o dedo chega no link (só nos navegadores que aceitam).
   Quem pediu menos movimento no sistema (prefers-reduced-motion) vê tudo parado. */

const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- revelar ao rolar ---------- */
const ALVOS = ".sec-topo, .videos > *, .grade > *, .lista > *, .opcoes > *, .etapas > *, .passos > *, .calendario, .tabela, .numeros > *, .ficha > *, .lado > *, .links-pilha > *";
const observador = "IntersectionObserver" in window && !calmo
  ? new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.classList.add("revelado");
        observador.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 })
  : null;

function preparar(raiz = document) {
  if (!observador) return;
  raiz.querySelectorAll(ALVOS).forEach(el => {
    if (el.dataset.revelar) return;
    el.dataset.revelar = "1";
    // nas grades e listas, cada item entra um pouco depois do anterior
    const irmaos = el.parentElement ? [...el.parentElement.children] : [];
    const i = Math.min(irmaos.indexOf(el), 8);
    el.style.setProperty("--atraso", `${Math.max(0, i) * 70}ms`);
    el.classList.add("revelar");
    observador.observe(el);
  });
}

/* ---------- números contando ---------- */
export function contar(el, para, sufixo = "") {
  const de = Number(el.dataset.valor ?? para);
  el.dataset.valor = para;
  if (calmo || de === para) { el.textContent = para + sufixo; return; }
  const inicio = performance.now(), dur = 700;
  const passo = agora => {
    const t = Math.min(1, (agora - inicio) / dur);
    const suave = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(de + (para - de) * suave) + sufixo;
    if (t < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

/* ---------- lista que muda de ordem desliza (técnica FLIP) ---------- */
export function antesDeReordenar(container) {
  const pos = new Map();
  [...container.children].forEach(el => pos.set(el, el.getBoundingClientRect()));
  return () => {
    if (calmo) return;
    [...container.children].forEach(el => {
      const antes = pos.get(el);
      if (antes == null) return;
      const agora = el.getBoundingClientRect(), x = antes.left - agora.left, y = antes.top - agora.top;
      if (!x && !y) return;
      el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], { duration: 550, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
  };
}

/* ---------- elemento novo surge por cima do antigo ---------- */
export function surgir(el, depois) {
  if (calmo) return depois();
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease" }).finished.then(depois, depois);
}

/* ---------- pontos acendendo um por um: votos, episódios e dias de live ---------- */
const ACENDEM = ".pontos, .semana";
const acendedor = observador && new IntersectionObserver(entradas => entradas.forEach(e => {
  if (!e.isIntersecting) return;
  acendedor.unobserve(e.target);
  const pontos = e.target.querySelectorAll(".v, .c, .tem .num"), passo = Math.min(45, 800 / pontos.length);
  pontos.forEach((p, i) => p.animate([{ transform: "scale(0)" }, { transform: "scale(1.25)", offset: .7 }, { transform: "none" }], { duration: 380, delay: 220 + i * passo, easing: "ease-out", fill: "backwards" }));
}), { threshold: .4 });
function acender(raiz) {
  if (!acendedor) return;
  const alvos = [...raiz.querySelectorAll(ACENDEM), ...(raiz.matches?.(ACENDEM) ? [raiz] : [])];
  alvos.forEach(el => {
    if (el.parentElement.dataset.acendeu || !el.querySelector(".v, .c, .tem")) return; // voto novo redesenha os pontos: só o novo se mexe
    el.parentElement.dataset.acendeu = "1";
    acendedor.observe(el);
  });
}

/* ---------- de uma página para outra ---------- */
/* a imagem do jogo clicado leva o nome "jogo"; na página do jogo, a imagem grande tem o mesmo nome, e o navegador liga as duas */
addEventListener("click", e => {
  const a = e.target.closest?.('a[href^="/jogos/"]');
  const imagem = a && (a.matches(".cena") ? a : a.querySelector(".cena, .mini") || a.closest(".cartao, .opcao, .jogando")?.querySelector(".cena"));
  if (!imagem) return;
  document.querySelectorAll("[data-jogo-clicado], .jogo-topo .cena").forEach(x => { x.style.viewTransitionName = "none"; delete x.dataset.jogoClicado; });
  imagem.style.viewTransitionName = "jogo";
  imagem.dataset.jogoClicado = "1";
}, true);
/* adianta a página do link em que a pessoa vai clicar */
if (HTMLScriptElement.supports?.("speculationrules")) {
  const regras = document.createElement("script");
  regras.type = "speculationrules";
  regras.textContent = JSON.stringify({ prerender: [{ where: { and: [{ href_matches: "/*" }, { not: { href_matches: "/api/*" } }, { not: { href_matches: "/admin*" } }, { not: { href_matches: "/telao*" } }] }, eagerness: "moderate" }] });
  document.head.append(regras);
}

/* ---------- imagens com fade ao carregar ---------- */
function fadeImagem(img) {
  if (img.dataset.fade) return;
  img.dataset.fade = "1";
  if (img.complete && img.naturalWidth) return;
  img.classList.add("carregando");
  img.addEventListener("load", () => img.classList.remove("carregando"), { once: true });
  img.addEventListener("error", () => img.classList.remove("carregando"), { once: true });
}

/* ---------- topo com sombra ao rolar ---------- */
function sombraTopo() {
  const topo = document.querySelector(".topo");
  if (topo) topo.classList.toggle("rolou", scrollY > 8);
}
addEventListener("scroll", sombraTopo, { passive: true });

/* conteúdo que chega depois (placar, vídeos, capas) também anima */
function varrer(raiz = document) {
  preparar(raiz);
  acender(raiz);
  raiz.querySelectorAll?.("img").forEach(fadeImagem);
}
new MutationObserver(lista => {
  for (const m of lista) m.addedNodes.forEach(n => { if (n.nodeType === 1) { varrer(n.parentElement || document); if (n.tagName === "IMG") fadeImagem(n); } });
}).observe(document.documentElement, { childList: true, subtree: true });

document.documentElement.classList.add("animado");
varrer();
sombraTopo();
