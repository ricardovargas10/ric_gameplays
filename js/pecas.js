// Peças que várias páginas usam: imagem do jogo, pontos, linha de lista e cartão de vídeo.
import { esc, slug } from "./componentes.js";
import { mesmoJogo } from "./agenda-dados.js";
import { ehJogo, urlPlaylist, urlUltimo } from "./util.js";
import { surgir } from "./animacoes.js";

/* ---------- nomes ---------- */
/* "Horizon: Forbidden West" aparece como "Horizon Forbidden West"; a última palavra curta não cai sozinha na outra linha */
export const nomeDe = j => esc(String(j.nome || "").replace(/:\s+/g, " ").replace(/\s+-\s+/g, " ")).replace(/ (\S{1,3})$/, "&nbsp;$1");
export const linkDe = j => "/jogos/" + slug(j.nome);

/* ---------- imagens: uma por jogo, a mesma no site inteiro ----------
   A cena de cada jogo mora em img/jogos, em dois tamanhos: nome.webp (grande) e nome-p.webp (cartões e listas). O navegador baixa só o que precisa.
   Ordem: a Capa do Notion, a cena escolhida, a primeira cena da loja e a capa da loja. Jogo novo já entra com a cena da loja.
   O número é o do jogo na Steam, para a cena continuar certa se o nome mudar no Notion; fora da Steam vale o nome. */
const CENAS = {
  "assassin-s-creed-black-flag": 242050, "boat-together": 3543890, "cyberpunk": 1091500, "death-stranding-2": 3280350, "eafc-26": 3405690, "euro-truck-simulator-2": 227300,
  "green-hell": 815370, "gta-v": 3240220, "horizon-forbidden-west": 2420110, "horizon-zero-dawn": 1151640, "level-devil": 3242750, "little-nightmares-ii": 860510, "peak": 3527290,
  "pigeon-agents": 5538620, "portal-2": 620, "pragmata": 3357650, "recur": 2595260, "red-dead-redemption-2": 1174180, "repo": 3241660, "resident-evil-3": 952060, "resident-evil-4": 2050650,
  "resident-evil-resistance": 952070, "stray": 1332010, "the-last-of-us-part-i": 1888930, "the-last-of-us-part-ii": 2531310, "the-witcher-1": 20900, "the-witcher-2": 20920, "the-witcher-3": 292030,
  "tick-tock-a-tale-for-two": 790740, "yap-yap": 3834090, "christmasing-around": 5433450, "lost-in-your-eyes": 4038300, "hytale": 0, "roblox": 0, "valorant": 0
};
/* cena de filme usada só enquanto a coluna Capa do Notion estiver vazia */
const CENAS_FILMES = { "pecadores": "https://assets.www.warnerbros.co.uk/drupal-root/public/sin11.jpg" };
export function cenaDaCasa(j) {
  const nome = slug(j.nome || ""), app = Number(String(j.lojaUrl || "").match(/app\/(\d+)/)?.[1]);
  const achada = Object.keys(CENAS).find(n => n === nome || (app && CENAS[n] === app));
  return achada ? `/img/jogos/${achada}.webp` : null;
}
/* a capa de filme tem uma versão leve, feita pelo site (api/capa-leve.php); a original fica de reserva */
const comLeve = url => (/^\/capas-filmes\//.test(url || "") ? [url + "-p.webp", url] : [url]);
const fotos = j => [...new Set([...comLeve(j.capaNotion), cenaDaCasa(j), j.fundo, ...comLeve(j.capa), CENAS_FILMES[slug(j.nome || "")]].filter(Boolean))];
const pequena = url => url.replace(/\.webp$/, "-p.webp");
const daCasa = url => /^\/img\/jogos\//.test(url || "");
const TAMANHOS = { mini: "104px", cartao: "(max-width: 720px) 80vw, 440px", grande: "(max-width: 1280px) 100vw, 1280px" };
const img = ([a, ...reservas], tam = "cartao") => (a ? `<img src="${esc(daCasa(a) ? pequena(a) : a)}"${daCasa(a) ? ` srcset="${pequena(a)} 640w, ${a} 1600w" sizes="${TAMANHOS[tam]}"` : ""}${reservas.length ? ` data-reserva="${esc(reservas.join("|"))}"` : ""} alt="" loading="lazy" decoding="async">` : "");
/* só a imagem; imagem de cartão (com o nome por baixo, se ela faltar); imagem pequena de listas */
export const foto = (j, tam) => img(fotos(j), tam);
export const cena = (j, tam) => `<span class="so-nome l">${nomeDe(j)}</span>` + foto(j, tam);
export const mini = (j, cls = "") => `<span class="mini ${cls}">${foto(j, "mini")}</span>`;
/* imagem grande (Início e página do jogo): a pequena aparece enquanto a grande chega, e na troca de jogo uma passa para a outra */
export function pintarCena(caixa, j) {
  const antigas = [...caixa.children], nova = document.createElement("span"), [a] = fotos(j);
  nova.className = "camada";
  if (daCasa(a)) nova.style.backgroundImage = `url("${pequena(a)}")`;
  nova.innerHTML = cena(j, "grande");
  caixa.append(nova);
  if (antigas.length) surgir(nova, () => antigas.forEach(x => x.remove()));
}

/* ---------- pontos ---------- */
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
/* um ponto por episódio; o último, em vermelho, é o mais novo */
export const pontosEpisodios = n => `<span class="pontos" aria-hidden="true">${Array.from({ length: Math.min(n, 120) }, (_, i) => `<i class="${i === Math.min(n, 120) - 1 ? "v" : "c"}"></i>`).join("")}</span>`;
/* um ponto por voto, até a meta; o próximo vazio pulsa */
export const pontosVotos = (votos, meta, cls = "") => `<span class="pontos pontos--votos ${cls}" style="--col:${Math.min(meta, 80)}" aria-hidden="true">${Array.from({ length: meta }, (_, i) => `<i class="${i < votos ? "v" : i === votos ? "p" : ""}"></i>`).join("")}</span>`;
/* filme não tem meta de votos (semMeta): os pontos vão de 40 em 40, conforme os votos chegam */
export const metaDePontos = j => (j.semMeta ? Math.max(40, Math.ceil((j.votos + 1) / 40) * 40) : j.metaVotos);
/* no começo vale o que já foi conquistado; perto da meta, o que falta */
export function textoVoto(j, lider) {
  if (j.semMeta) return j.votos ? plural(j.votos, "voto", "votos") + (lider ? ", na frente" : "") : "Seja o primeiro voto";
  if (j.ordemMeta != null) return "Lugar garantido na fila";
  if (!j.votos) return "Seja o primeiro voto";
  if (j.votos >= j.metaVotos / 2) return `Faltam ${j.metaVotos - j.votos} votos`;
  return plural(j.votos, "voto", "votos") + (lider ? ", na frente" : "");
}

/* ---------- cartão de jogo: imagem, nome e um dado ---------- */
export const cartaoJogo = (j, info = "") => `<a class="cartao" href="${linkDe(j)}"><span class="cena">${foto(j)}</span><span class="dentro" style="gap: 2px"><span class="n">${nomeDe(j)}</span><span class="mut s">${info}</span></span></a>`;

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
/* miniatura do YouTube em webp: a de 1280 só no cartão grande, a de 640 nos outros */
const capaVideo = (v, grande) => img([`https://i.ytimg.com/vi_webp/${v.id}/${grande ? "maxres" : "sd"}default.webp`, String(v.thumb).replace("hqdefault", "maxresdefault"), v.thumb]);
/* vídeo em cartão: imagem, título, playlist com o ano e o botão de assistir */
export function cartaoVideo(v, listas = [], jogos = [], grande = false) {
  const p = listas.find(x => ehJogo(x) && x.videos?.includes(v.id)), j = p && jogos.find(x => mesmoJogo(x.nome, p.titulo)), titulo = esc(tituloVideo(v.titulo, jogos)), url = `href="${esc(v.url)}" target="_blank" rel="noopener"`;
  return `
    <article class="cartao video">
      <a ${url} class="cena" aria-label="${titulo}">${capaVideo(v, grande)}<span class="toca${grande ? "" : " toca--menor"}"></span></a>
      <div class="video-pe"><div><h3><a ${url}>${titulo}</a></h3>${grande ? `<p class="mut">Publicado em ${new Date(v.data).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "long" })} no canal Ric Gameplays</p>` : ""}${p ? `<a class="serie" href="${esc(urlPlaylist(p))}" target="_blank" rel="noopener">Playlist ${j ? nomeDe(j) : esc(p.titulo)}${p.ano ? `, ${p.ano}` : ""}</a>` : ""}</div>${grande ? `<a class="botao botao--escuro" ${url}>Assista ao vídeo</a>` : ""}</div>
    </article>`;
}
/* campanha no YouTube: a cena do jogo, o nome, os episódios e o botão que abre a playlist no primeiro */
export function cartaoCampanha(p, j) {
  const url = `href="${esc(urlPlaylist(p))}" target="_blank" rel="noopener"`, nome = j ? nomeDe(j) : esc(p.titulo);
  return `<article class="cartao video"><a ${url} class="cena" aria-label="${nome}">${j ? cena(j) : `<span class="so-nome l">${esc(p.titulo)}</span>`}</a><div class="video-pe"><div><h3 class="n">${nome}</h3><p class="mut s">${plural(p.quantos, "episódio", "episódios")}${p.ano ? ", " + p.ano : ""}</p>${pontosEpisodios(p.quantos)}<div class="botoes" style="margin-top: 16px"><a class="botao botao--peq" ${url}>Assista ao primeiro episódio</a><a class="botao botao--peq" href="${esc(urlUltimo(p))}" target="_blank" rel="noopener">Assista ao último episódio</a></div></div></div></article>`;
}
/* jogo com um vídeo só: etiqueta com a foto do jogo */
export const etiquetaJogo = (p, j) => `<a class="etiqueta" href="${esc(urlPlaylist(p))}" target="_blank" rel="noopener">${j ? foto(j, "mini") : ""}<span>${j ? nomeDe(j) : esc(p.titulo)}</span></a>`;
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
