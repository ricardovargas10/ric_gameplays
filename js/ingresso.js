// O ingresso do CineRic: um recibo de cinema em HTML, preenchido com a noite que vem do Notion. Estilo em css/cineric.css.
import { esc } from "./componentes.js";
import { contagem, horaDe, semanaDe, diaMes } from "./cineric-dados.js";

const linha = (a, b) => (b ? `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>` : "");
/* letra do nome: a maior que cabe na largura do recibo sem cortar a palavra mais comprida */
const letra = nome => { const maior = Math.max(...nome.split(/\s+/).map(p => p.length)); return Math.min(nome.length > 24 ? 13 : nome.length > 14 ? 17 : 23, 214 / maior).toFixed(1); };

/* noite: { inicio, filme, rotulo }; semDados: o Notion ainda não respondeu (ou está fora do ar) */
export function ingresso(noite, { noAr = false, semDados = false, agora = new Date() } = {}) {
  const f = noite.filme, nome = f ? f.nome : semDados ? "CineRic" : "React a confirmar", falta = contagem(noite.inicio, agora);
  return `<article class="ingresso" aria-label="Próximo react do CineRic">
    <img class="ingresso-rosto" src="/img/cineric/mascote.webp" alt="" width="76" height="85">
    <span class="cine-logo" aria-hidden="true"></span>
    <p class="ingresso-data">${semanaDe(noite.inicio)}, ${diaMes(noite.inicio)}, às ${horaDe(noite.inicio)}</p>
    <hr>
    ${f ? "<p>React de:</p>" : ""}
    <h2 style="--letra: ${letra(nome)}cqi">${esc(nome)}</h2>
    <hr>
    <dl>${f ? linha("Gênero", (f.generos || []).slice(0, 2).join("/")) + linha("Ano", f.ano) + linha("Escolha", noite.rotulo) : linha("Live", "às 19h") + linha("React", "às " + horaDe(noite.inicio))}</dl>
    <hr>
    <p class="ingresso-conta">${noAr ? "Ao vivo agora" : falta || "Começa em instantes"}</p>
    <img class="ingresso-barras" src="/img/cineric/barras.svg" alt="" width="400" height="60">
    <p class="ingresso-pe">Ao vivo na Twitch</p>
  </article>`;
}
