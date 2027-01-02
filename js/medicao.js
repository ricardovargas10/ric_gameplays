// Medição de visitas (Google Analytics pela tag do Google) com aviso de cookies (LGPD).
// Só roda no site publicado: no PC (localhost) e no telão (vai para a live) não mede nem mostra aviso.
// Até a pessoa aceitar, o Google não grava cookie (modo de consentimento negado por padrão).
const IDS = ["GTM-TB5XFKC3", "GTM-PRXDKVMK"]; // Temeron e pessoal
const CHAVE = "ric-cookies"; // "sim" ou "nao"
const local = ["localhost", "127.0.0.1"].includes(location.hostname);
const telao = location.pathname.startsWith("/telao");
const teste = new URLSearchParams(location.search).has("testeCookies"); // para ver o aviso no PC sem medir nada

let escolha = null;
try { escolha = localStorage.getItem(CHAVE); } catch {}

const quandoAbrir = fn => (document.prerendering ? document.addEventListener("prerenderingchange", fn, { once: true }) : fn()); // página adiantada só conta quando a pessoa entra nela
if (!local && !telao) quandoAbrir(() => {
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  gtag("consent", "default", {
    analytics_storage: escolha === "sim" ? "granted" : "denied",
    ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied",
    wait_for_update: 500
  });
  gtag("js", new Date());
  for (const id of IDS) {
    const s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=" + id;
    document.head.appendChild(s);
  }
});

function decidir(sim) {
  try { localStorage.setItem(CHAVE, sim ? "sim" : "nao"); } catch {}
  if (window.gtag) gtag("consent", "update", { analytics_storage: sim ? "granted" : "denied" });
  document.querySelector(".aviso-cookies")?.remove();
}

function mostrarAviso() {
  const aviso = document.createElement("div");
  aviso.className = "aviso-cookies";
  aviso.setAttribute("role", "dialog");
  aviso.setAttribute("aria-label", "Aviso de cookies");
  aviso.innerHTML = `
    <div class="aviso-cookies-dentro">
      <p>Utilizamos cookies para melhorar sua experiência no site. Ao clicar em "Aceitar", você concorda com o uso de cookies, conforme a nossa <a href="/privacidade">Política de privacidade</a>.</p>
      <div class="aviso-cookies-botoes">
        <button type="button" class="botao botao--secundario botao--peq" data-cookies="nao">Recusar</button>
        <button type="button" class="botao botao--escuro botao--peq" data-cookies="sim">Aceitar</button>
      </div>
    </div>`;
  aviso.addEventListener("click", e => {
    const b = e.target.closest("[data-cookies]");
    if (b) decidir(b.dataset.cookies === "sim");
  });
  document.body.appendChild(aviso);
}

if ((!local && !telao && !escolha) || teste) {
  if (document.body) mostrarAviso(); else document.addEventListener("DOMContentLoaded", mostrarAviso);
}
