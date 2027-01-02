// Troca os textos da página para o inglês, sem mexer no desenho. Só é baixado quando a pessoa escolhe inglês (js/idioma.js).
// Os textos ficam em textos-en.js. O que chega depois (placar, vídeos, agenda) também é traduzido, assim que entra na página.
import { TEXTOS, REGRAS } from "./textos-en.js";

const limpo = s => s.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
const ou = x => traduzir(x) ?? x;
/* lista curta ("Tiro, RPG", "Terror/Drama", "2025 · Drama"): traduz parte por parte */
function emPartes(t) {
  if (t.length > 110 || /[.!?:]/.test(t)) return null;
  for (const sep of [" · ", ", ", "/"]) {
    if (!t.includes(sep)) continue;
    const antes = t.split(sep), depois = antes.map(ou);
    if (depois.some((x, i) => x !== antes[i])) return depois.join(sep);
  }
  return null;
}
export function traduzir(original) {
  const t = limpo(original);
  if (!t || !/[a-zà-ú]/i.test(t)) return null;
  if (Object.hasOwn(TEXTOS, t)) return TEXTOS[t];
  /* mais de uma frase: só troca se todas tiverem tradução */
  const frases = t.split(/(?<=[.!?]) (?=[A-ZÀ-Ú])/);
  if (frases.length > 1) {
    const novas = frases.map(f => { const x = traduzir(f) ?? traduzir(f.replace(/\.$/, "")); return x && (/[.!?]$/.test(x) ? x : x + "."); });
    if (novas.every(Boolean)) return novas.join(" ");
  }
  for (const [como, fica] of REGRAS) { const m = t.match(como); if (m) return fica(...m.slice(1), ou); }
  const partes = emPartes(t);
  if (partes) return partes;
  return null;
}
/* "Jogos do canal · Ric Gameplays" */
const titulo = t => t.split(" · ").map(ou).join(" · ");

const prontos = new WeakMap(), ATRIBUTOS = ["aria-label", "placeholder", "alt", "title"], FORA = "script, style, noscript, [translate=no]";
function trocarTexto(no) {
  if (prontos.get(no) === no.data || no.parentElement?.closest(FORA)) return;
  const novo = traduzir(no.data);
  if (novo == null) return;
  no.data = no.data.match(/^\s*/)[0] + novo + no.data.match(/\s*$/)[0];
  prontos.set(no, no.data);
}
function trocarAtributo(el, a) {
  const v = el.getAttribute(a), novo = v && !el.closest(FORA) && traduzir(v);
  if (novo && novo !== v && el.dataset.en !== v) { el.dataset.en = novo; el.setAttribute(a, novo); }
}
function varrer(raiz) {
  if (raiz.nodeType === 3) return trocarTexto(raiz);
  if (raiz.nodeType !== 1) return;
  const passeio = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT);
  for (let n; (n = passeio.nextNode());) trocarTexto(n);
  for (const el of [raiz, ...raiz.querySelectorAll(ATRIBUTOS.map(a => `[${a}]`).join(","))]) for (const a of ATRIBUTOS) if (el.hasAttribute(a)) trocarAtributo(el, a);
}
function cabeca() {
  const t = titulo(document.title);
  if (t !== document.title) document.title = t;
}
function comecar() {
  varrer(document.body);
  cabeca();
  new MutationObserver(lista => {
    for (const m of lista) {
      if (m.type === "childList") m.addedNodes.forEach(varrer);
      else if (m.type === "characterData") trocarTexto(m.target);
      else trocarAtributo(m.target, m.attributeName);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
  new MutationObserver(cabeca).observe(document.head, { childList: true, subtree: true, characterData: true });
  document.documentElement.classList.remove("traduzindo");
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", comecar); else comecar();
