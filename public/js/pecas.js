// Peças que várias páginas usam: imagem do jogo, pontos, linha de lista e cartão de vídeo.
import { esc, slug } from "./componentes.js";
import { mesmoJogo } from "./agenda-dados.js";
import { ehJogo, urlPlaylist, urlUltimo } from "./util.js";

/* ---------- nomes ---------- */
/* "Horizon: Forbidden West" aparece como "Horizon Forbidden West"; a última palavra curta não cai sozinha na outra linha */
export const nomeDe = j => esc(String(j.nome || "").replace(/:\s+/g, " ").replace(/\s+-\s+/g, " ")).replace(/ (\S{1,3})$/, "&nbsp;$1");
export const linkDe = j => "/jogos/" + slug(j.nome);

/* ---------- imagens ----------
   Imagem grande da Início e da página do jogo: cena escolhida à mão para os jogos em destaque; nos outros, a arte da Steam sem letreiro e, se faltar, uma cena ou a capa. */
const CENAS = { "horizon-forbidden-west": "horizon", "little-nightmares-ii": "nightmares", "red-dead-redemption-2": "rdr2", "death-stranding-2": "ds2", "pragmata": "pragmata" };
/* cena de filme usada só enquanto a coluna Capa do Notion estiver vazia (a do Notion sempre vale por cima) */
const CENAS_FILMES = { "pecadores": "https://assets.www.warnerbros.co.uk/drupal-root/public/sin11.jpg" };
const img = (urls, cls = "") => {
  const [a, ...r] = [...new Set(urls.filter(Boolean))];
  return a ? `<img src="${esc(a)}"${r.length ? ` data-reserva="${esc(r.join("|"))}"` : ""}${cls ? ` class="${cls}"` : ""} alt="" loading="lazy">` : "";
};
export function cena(j) {
  const steam = String(j.lojaUrl || "").match(/app\/(\d+)/)?.[1], feita = CENAS[slug(j.nome)];
  return `<span class="so-nome l">${nomeDe(j)}</span>` + img([feita && `/img/jogos/${feita}.jpg`, steam && `https://shared.steamstatic.com/store_item_assets/steam/apps/${steam}/library_hero.jpg`, j.fundo, j.capa || CENAS_FILMES[slug(j.nome)]]);
}
/* imagem dos cartões: a arte promocional com o logo do jogo (nos filmes, a capa do Notion) */
const artes = j => [j.thumb, j.capa, CENAS_FILMES[slug(j.nome || "")], j.fundo];
export const thumb = j => `<span class="so-nome l">${nomeDe(j)}</span>` + img(artes(j));
/* imagem pequena, para listas e votação */
export const mini = (j, cls = "") => `<span class="mini ${cls}">${img(artes(j))}</span>`;

/* ---------- pontos ---------- */
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
/* um ponto por episódio; o último, em vermelho, é o mais novo */
export const pontosEpisodios = n => `<span class="pontos" aria-hidden="true">${Array.from({ length: Math.min(n, 120) }, (_, i) => `<i class="${i === Math.min(n, 120) - 1 ? "v" : "c"}"></i>`).join("")}</span>`;
/* um ponto por voto, até a meta; o próximo vazio pulsa */
export const pontosVotos = (votos, meta, cls = "") => `<span class="pontos pontos--votos ${cls}" style="--col:${Math.min(meta, 80)}" aria-hidden="true">${Array.from({ length: meta }, (_, i) => `<i class="${i < votos ? "v" : i === votos ? "p" : ""}"></i>`).join("")}</span>`;
/* no começo vale o que já foi conquistado; perto da meta, o que falta */
export function textoVoto(j, lider) {
  if (j.ordemMeta != null) return "Lugar garantido na fila";
  if (!j.votos) return "Seja o primeiro voto";
  if (j.votos >= j.metaVotos / 2) return `Faltam ${j.metaVotos - j.votos} votos`;
  return plural(j.votos, "voto", "votos") + (lider ? ", na frente" : "");
}

/* ---------- cartão de jogo: imagem, nome e um dado ---------- */
export const cartaoJogo = (j, info = "") => `<a class="cartao" href="${linkDe(j)}"><span class="cena">${img(artes(j))}</span><span class="dentro" style="gap: 2px"><span class="n">${nomeDe(j)}</span><span class="mut s">${info}</span></span></a>`;

/* ---------- vídeos ---------- */
/* Os títulos do YouTube são escritos em maiúsculas. No site saem em minúsculas, menos os nomes próprios desta lista
   e os nomes dos jogos. Nome novo que aparecer errado: acrescente aqui. */
const NOMES = ["Aloy", "Natal", "Zenith", "Hefesto", "Tebas", "Ric", "Ipanema", "Twitch", "YouTube", "Discord", "Brasil", "Inter", "Ellie", "Joel", "Porto", "Alegre", "Amazônia", "Arthur", "Morgan"];
export function tituloVideo(titulo, jogos = []) {
  const t = titulo.split("|")[0].trim();
  if (t !== t.toUpperCase() || !/[A-ZÀ-Ú]{4}/.test(t)) return t;
  let r = t.toLowerCase().replace(/(^|[.!?]\s+)(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
  for (const n of [...jogos.map(j => j.nome), ...NOMES]) r = r.replace(new RegExp(`(?<!\\p{L})${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "giu"), n);
  return r;
}
const capaVideo = v => img([String(v.thumb).replace("hqdefault", "maxresdefault"), v.thumb]);
/* vídeo em cartão: imagem, título, playlist com o ano e o botão de assistir */
export function cartaoVideo(v, listas = [], jogos = [], grande = false) {
  const p = listas.find(x => ehJogo(x) && x.videos?.includes(v.id)), j = p && jogos.find(x => mesmoJogo(x.nome, p.titulo)), titulo = esc(tituloVideo(v.titulo, jogos)), url = `href="${esc(v.url)}" target="_blank" rel="noopener"`;
  return `
    <article class="cartao video">
      <a ${url} class="cena" aria-label="${titulo}">${capaVideo(v)}<span class="toca${grande ? "" : " toca--menor"}"></span></a>
      <div class="video-pe"><div><h3><a ${url}>${titulo}</a></h3>${grande ? `<p class="mut">Publicado em ${new Date(v.data).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "long" })} no canal Ric Gameplays</p>` : ""}${p ? `<a class="serie" href="${esc(urlPlaylist(p))}" target="_blank" rel="noopener">Playlist ${j ? nomeDe(j) : esc(p.titulo)}${p.ano ? `, ${p.ano}` : ""}</a>` : ""}</div>${grande ? `<a class="botao botao--escuro" ${url}>Assista ao vídeo</a>` : ""}</div>
    </article>`;
}
/* campanha no YouTube: a cena do jogo, o nome, os episódios e o botão que abre a playlist no primeiro */
export function cartaoCampanha(p, j) {
  const url = `href="${esc(urlPlaylist(p))}" target="_blank" rel="noopener"`, nome = j ? nomeDe(j) : esc(p.titulo);
  return `<article class="cartao video"><a ${url} class="cena" aria-label="${nome}">${j ? thumb(j) : `<span class="so-nome l">${esc(p.titulo)}</span>`}</a><div class="video-pe"><div><h3 class="n">${nome}</h3><p class="mut s">${plural(p.quantos, "episódio", "episódios")}${p.ano ? ", " + p.ano : ""}</p>${pontosEpisodios(p.quantos)}<div class="botoes" style="margin-top: 16px"><a class="botao botao--peq" ${url}>Assista ao primeiro episódio</a><a class="botao botao--peq" href="${esc(urlUltimo(p))}" target="_blank" rel="noopener">Assista ao último episódio</a></div></div></div></article>`;
}
/* jogo com um vídeo só: etiqueta com a foto do jogo */
export const etiquetaJogo = (p, j) => `<a class="etiqueta" href="${esc(urlPlaylist(p))}" target="_blank" rel="noopener">${j?.capa ? `<img src="${esc(j.thumb || j.capa)}" alt="">` : ""}<span>${j ? nomeDe(j) : esc(p.titulo)}</span></a>`;
/* gravação de live: data, jogo (ou assunto), número da live e o botão de assistir */
export function linhaLive(v, jogo = "") {
  const numero = v.titulo.match(/LIVE (\d+)\/\d+/i)?.[1], titulo = tituloVideo(v.titulo.replace(/\s*\|?\s*LIVE \d+\/\d+\s*$/i, "")), nome = jogo || titulo || (numero ? "Live " + numero : "Live completa");
  const data = new Date(v.data).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "short" }).replace(".", "").replace(" de ", " ");
  return `<li><a class="linha linha--data" href="${esc(v.url)}" target="_blank" rel="noopener" aria-label="Assista à live ${esc(numero || "")}: ${esc(nome)}"><time datetime="${esc(v.data)}">${data}</time><span class="nome m">${esc(nome)}${jogo && titulo ? ` <span class="mut" style="font-weight: 400">${esc(titulo)}</span>` : ""}</span><span class="fim s">${numero && nome !== "Live " + numero ? "Live " + numero : ""}</span><span class="redondo redondo--play"></span></a></li>`;
}
export const semVideos = url => `<p class="mut">Os vídeos não carregaram agora. <a class="liga" href="${url}" target="_blank" rel="noopener">Assista no YouTube</a></p>`;

/* só redesenha quando os dados mudam */
export function aoMudar(fn) {
  let antes;
  return (chave, ...args) => { const a = JSON.stringify(chave); if (a !== antes) { antes = a; fn(...args); } };
}

/* ---------- etapas do jogo no canal: na votação, na fila, jogando e zerado ----------
   com "estado", mostra quantos jogos há em cada etapa; com "aqui", destaca a etapa de um jogo */
export function etapaDe(j) {
  if (j.frequente) return -1; // jogos de toda semana não passam por etapas
  if (j.status === "Jogando") return 2;
  if (j.status === "Zerado") return 3;
  if (j.status === "Feito") return -1; // jogado, sem zerar
  if (j.ordemMeta != null) return 1;
  return j.opcao ? 0 : -1;
}
const ETAPAS = [["Na votação", "/votacao#escolha"], ["Na fila", "/jogos#fila"], ["Jogando", "/jogos#secJogando"], ["Zerados", "/jogos#zerados"]];
export function etapas({ todos = null, aqui = -1 } = {}) {
  const conta = todos && todos.reduce((c, j) => { const e = etapaDe(j); if (e >= 0) c[e]++; return c; }, [0, 0, 0, 0]);
  return ETAPAS.map(([nome, url], i) => `<li${i === aqui ? ' class="aqui" aria-current="step"' : ""}>${conta ? `<a href="${url}"><b>${conta[i]}</b>${nome}</a>` : `<span>${i === 3 ? "Zerado" : nome}</span>`}</li>`).join("");
}
