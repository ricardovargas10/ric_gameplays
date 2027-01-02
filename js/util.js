// Peças de dados que várias páginas usam: vídeos do YouTube, datas, capas, status do jogo e últimos votos.
import { esc, slug } from "./componentes.js";
import { mesmoJogo } from "./agenda-dados.js";

/* "há 3 dias" */
export function quando(iso) {
  const d = (Date.now() - new Date(iso)) / 86400000;
  if (!(d >= 0)) return "";
  if (d < 1) return "hoje";
  if (d < 2) return "ontem";
  if (d < 30) return `há ${Math.floor(d)} dias`;
  const m = Math.floor(d / 30);
  return m < 12 ? `há ${m} ${m === 1 ? "mês" : "meses"}` : `há ${Math.floor(m / 12)} ${m < 24 ? "ano" : "anos"}`;
}

/* vídeos longos de um canal (gameplays, lives ou vlogs), pela Hostinger; guardados na página por 5 min */
const cacheVideos = {};
export async function videos(canal = "gameplays") {
  if (!cacheVideos[canal]) cacheVideos[canal] = fetch(`/api/videos.php?canal=${canal}`).then(r => (r.ok ? r.json() : [])).catch(() => []);
  return cacheVideos[canal];
}
/* playlists do @ric_gameplays, uma por jogo: { id, titulo, quantos, ano, primeiro } (api/playlists.php).
   O mesmo jogo pode ter mais de uma playlist, uma por vez que foi jogado: o ano diferencia. */
let cachePlaylists;
export const playlists = () => (cachePlaylists ||= fetch("/api/playlists.php").then(r => (r.ok ? r.json() : [])).catch(() => []));
export const ehJogo = p => !/^react/i.test(p.titulo);
export const playlistsDoJogo = (lista, nome) => lista.filter(p => mesmoJogo(p.titulo, nome)).sort((a, b) => b.ano - a.ano);
export const urlPlaylist = p => (p.primeiro ? `https://www.youtube.com/watch?v=${p.primeiro}&list=${p.id}` : `https://www.youtube.com/playlist?list=${p.id}`); // começa no primeiro episódio
/* "Jogado em 2026 · 38 vídeos" */
export const urlUltimo = p => (p.videos?.length ? `https://www.youtube.com/watch?v=${p.videos.at(-1)}&list=${p.id}` : urlPlaylist(p)); // abre no episódio mais novo
export const resumoPlaylist = p => [p.ano && `${ehJogo(p) ? "Jogado" : "Gravado"} em ${p.ano}`, `${p.quantos} ${p.quantos === 1 ? "vídeo" : "vídeos"}`].filter(Boolean).join(" · ");
export function cartaoPlaylist(p, jogos = []) {
  const nome = jogos.find(j => mesmoJogo(j.nome, p.titulo))?.nome || p.titulo;
  return `
    <a class="video" href="${esc(urlPlaylist(p))}" target="_blank" rel="noopener">
      <span class="capa">${p.primeiro ? `<img src="https://i.ytimg.com/vi/${esc(p.primeiro)}/hqdefault.jpg" alt="" loading="lazy">` : `<span class="capa-reserva">${esc(nome)}</span>`}</span>
      <h3>${esc(nome)}</h3>
      <p>${resumoPlaylist(p)}</p>
    </a>`;
}

/* vídeo com a playlist do jogo embaixo: "Playlist Stray · Jogado em 2026" (o link abre no primeiro episódio) */
export function cartaoVideoComPlaylist(v, listas = [], jogos = []) {
  const p = listas.find(x => ehJogo(x) && x.videos?.includes(v.id));
  const nome = p && (jogos.find(j => mesmoJogo(j.nome, p.titulo))?.nome || p.titulo);
  return `
    <div class="video-recente">${cartaoVideo(v)}${p ? `
      <p class="video-playlist"><a href="${esc(urlPlaylist(p))}" target="_blank" rel="noopener">Playlist ${esc(nome)}</a>${p.ano ? ` · Jogado em ${p.ano}` : ""}</p>` : ""}
    </div>`;
}

/* gravações das lives: tira o "🔴 AO VIVO!" do título e junta as partes da mesma live (fica a primeira) */
export const gravacoes = lista => lista.filter(v => !/- Parte \d+\s*$/i.test(v.titulo))
  .map(v => ({ ...v, titulo: v.titulo.replace(/^🔴\s*AO VIVO\s*!?\s*\|?\s*/iu, "").replace(/^./u, l => l.toUpperCase()) }));

export function cartaoVideo(v) {
  return `
    <a class="video" href="${esc(v.url)}" target="_blank" rel="noopener">
      <span class="capa"><img src="${esc(v.thumb)}" alt="" loading="lazy"></span>
      <h3>${esc(v.titulo)}</h3>
      <p>${quando(v.data)}</p>
    </a>`;
}

/* capa com reserva: mostra o nome enquanto carrega ou se a imagem falhar */
export function capaHTML(url, nome, { vertical = false, reserva = "" } = {}) {
  const r = reserva && reserva !== url ? ` data-reserva="${esc(reserva)}"` : "";
  return `<span class="capa${vertical ? " capa--vertical" : ""}"><span class="capa-reserva">${esc(nome)}</span>${url ? `<img src="${esc(url)}" alt="" loading="lazy"${r}>` : ""}</span>`;
}
/* imagem que falha: tenta a reserva; sem reserva, fica o nome do jogo */
document.addEventListener("error", e => {
  const img = e.target;
  if (img.tagName !== "IMG") return;
  // data-reserva aceita mais de um endereço, separados por "|"
  const [proxima, ...resto] = (img.dataset.reserva || "").split("|");
  if (!proxima) return img.remove();
  if (resto.length) img.dataset.reserva = resto.join("|"); else delete img.dataset.reserva;
  img.removeAttribute("srcset"); // o srcset vale mais que o src
  img.src = proxima;
}, true);

/* capa 16:9 do jogo com nome e modo (Início, Jogos, página do jogo, telão) */
export function capaJogo(j) {
  return `
    <a class="capa-jogo" href="/jogos/${slug(j.nome)}">
      ${capaHTML(j.capa || j.capaVertical, j.nome)}
      <strong>${esc(j.nome)}</strong>
      <span>${esc(j.tipo || "")}</span>
    </a>`;
}

/* frequentes: os "Frequente" antes dos "De vez em quando" */
export const ordenarFrequentes = lista => [...lista].sort((a, b) => (b.frequencia === "Frequente") - (a.frequencia === "Frequente"));

/* o que o jogo é no canal, em uma frase */
/* lugar na fila, contando só quem ainda está nela (quem já começou a ser jogado sai) */
export const lugarNaFila = (j, lista) => lista.filter(x => x.ordemMeta != null && x.status !== "Jogando" && !["Zerado", "Feito"].includes(x.status) && x.ordemMeta <= j.ordemMeta).length;
/* "Atualizado em 08/12, às 11h54": o placar só muda com o app Votação aberto no PC */
export const atualizadoEm = t => (t ? `Atualizado em ${new Date(t).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", ", às ").replace(/:(\d\d)$/, "h$1")}` : "");

export function statusNoCanal(j, todos = []) {
  if (j.frequente) return j.frequencia === "Frequente"
    ? "Frequente, jogado toda semana nas lives. Não participa da votação."
    : "Jogado de vez em quando nas lives, sem participar da votação.";
  if (j.status === "Jogando") return "Em andamento nas lives.";
  if (j.status === "Zerado") return "Zerado no canal.";
  if (j.status === "Feito") return "Já jogado no canal.";
  if (j.ordemMeta != null) return `Meta de votos atingida. É o ${lugarNaFila(j, todos) || 1}º da fila.`;
  if (j.opcao) return `Na votação: ${j.votos} de ${j.metaVotos} votos da meta. Resgate "Jogo: ${j.nome}" com RicPoints na Twitch.`;
  if (j.status === "Pausado") return "Pausado por enquanto. Pode voltar.";
  if (j.status === "Joguei no off") return "Jogado fora das lives.";
  return "Na lista de jogos do canal.";
}
export function pilulaStatus(j) {
  if (j.frequente) return j.frequencia === "Frequente" ? "Frequente" : "De vez em quando";
  if (j.status === "Jogando") return "Jogando";
  if (j.status === "Zerado") return "Zerado";
  if (j.status === "Feito") return "Já jogado";
  if (j.ordemMeta != null) return "Na fila";
  if (j.opcao) return "Na votação";
  if (j.status === "Pausado") return "Pausado";
  return null;
}

/* últimos votos: votos seguidos da mesma pessoa no mesmo jogo viram um item só, com a quantidade */
export function agruparVotos(lista) {
  const grupos = [];
  for (const u of lista) {
    const g = grupos.find(x => x.quem === u.quem && x.jogoId === u.jogoId);
    if (g) { g.conta++; g.n = Math.max(g.n || 0, u.n || 0); } else grupos.push({ ...u, conta: 1 });
  }
  return grupos.map(g => ({ ...g, total: Math.max(g.n || 0, g.conta) }));
}
export const textoVotos = n => `${n} ${n === 1 ? "voto" : "votos"}`;

/* servidores de Hytale em que o Ric joga (endereço: preencher quando tiver) */
export const SERVIDORES_HYTALE = [
  { nome: "O Condado", texto: "Servidor da comunidade, usado nas lives de Hytale.", endereco: null },
  { nome: "Hytale Roleplay", texto: "Servidor de interpretação de personagens.", endereco: null }
];
export function servidoresHTML(grande = false) {
  return SERVIDORES_HYTALE.map(s => `
    <div class="servidor${grande ? " servidor--grande" : ""}">
      <p class="servidor-nome">${esc(s.nome)}</p>
      <p class="servidor-texto">${esc(s.texto)}</p>
      ${s.endereco ? `<p class="servidor-endereco">Endereço: <code>${esc(s.endereco)}</code> <button type="button" class="copiar" data-copiar="${esc(s.endereco)}">Copiar</button></p>` : ""}
    </div>`).join("");
}
document.addEventListener("click", e => {
  const b = e.target.closest?.("[data-copiar]");
  if (!b) return;
  navigator.clipboard?.writeText(b.dataset.copiar).then(() => { b.textContent = "Copiado"; setTimeout(() => (b.textContent = "Copiar"), 1600); });
});
