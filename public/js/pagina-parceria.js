// Página de um jogo de estúdio (/parcerias/<jogo>): capa, estúdio, vídeo, cortes, Steam e números.
import { esc } from "./componentes.js";
import { buscarParcerias, idVideo, SITUACAO, srcs } from "./parcerias-dados.js";
import { T, IDIOMA, fraseDaLive } from "./textos-parcerias.js";

const $ = id => document.getElementById(id), alvo = decodeURIComponent(location.pathname.replace(/\/+$/, "").split("/").pop() || "");
const botao = (texto, url, cls = "") => (url ? `<a class="botao ${cls}" href="${esc(url)}" target="_blank" rel="noopener">${texto}</a>` : "");

buscarParcerias(IDIOMA).then(jogos => {
  const j = jogos.find(x => x.slug === alvo);
  if (!j) { document.title = `${T.naoAchou} · Ric Gameplays`; $("conteudo").innerHTML = `<section class="sec"><div class="w"><h1 class="g">${T.naoAchou}</h1><div class="botoes" style="margin-top: 28px"><a class="botao botao--principal" href="${T.base}">${T.volte}</a></div></div></section>`; return; }
  const v = idVideo(j.video);
  document.title = `${j.nome} · ${T.nome} · Ric Gameplays`;
  document.querySelector('meta[name="description"]').content = T.descricao(j.nome, j.estudio);
  $("caminho").textContent = $("nome").textContent = j.nome;
  $("rotulo").textContent = SITUACAO[IDIOMA][j.situacao] || "";
  if (j.capa) $("cena").innerHTML = `<img src="${esc(j.capa)}"${srcs(j.capa, "(max-width: 1080px) 70vw, 850px")} alt="" width="1232" height="693" fetchpriority="high">`; else $("cena").innerHTML = `<span class="so-nome l">${esc(j.nome)}</span>`;
  $("estudio").innerHTML = `${j.codigo ? `<img class="bandeira bandeira--peq" src="/img/bandeiras/${j.codigo}.svg" alt="" width="20" height="20">` : ""}${esc([j.estudio, j.cidade, j.pais].filter(Boolean).join(", "))}`;
  $("texto").textContent = j.texto || "";
  $("acoes").innerHTML = botao(T.steam, j.steam, "botao--principal") + botao(T.kit, j.kit);
  const live = fraseDaLive(j);
  $("aviso").innerHTML = [live, j.extra, T.chaves].filter(Boolean).map(t => `<p>${esc(t)}</p>`).join("");
  $("ficha").innerHTML = [[T.estudio, j.estudio], [T.pais, [j.cidade, j.pais].filter(Boolean).join(", ")], [T.jogadores, j.jogadores], [T.lancamento, j.lancamento], [T.publicado, j.publicados ? T.conteudos(j.publicados) : ""], ["", j.visualizacoes ? T.visualizacoes(j.visualizacoes) : ""]].filter(x => x[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("");
  $("secVideo").hidden = !v;
  if (v) {
    $("video").innerHTML = `<button type="button" class="cena cena--solta" aria-label="${T.video}: ${esc(j.nome)}"><img src="https://i.ytimg.com/vi_webp/${v}/maxresdefault.webp" data-reserva="https://i.ytimg.com/vi/${v}/hqdefault.jpg" alt="" loading="lazy"><span class="toca"></span></button>`;
    $("video").firstChild.addEventListener("click", e => {
      const caixa = document.createElement("div");
      caixa.className = "cena cena--solta";
      caixa.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${v}?autoplay=1" title="${esc(j.nome)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
      e.currentTarget.replaceWith(caixa);
    });
    $("curtos").innerHTML = (j.curtos ? `<h3 class="n">${T.tituloCurtos}</h3><p class="mut">${T.textoCurtos(j.curtos)}</p>` : "") + `<div class="botoes">${j.curtos ? botao(T.curtos(j.curtos), j.linkCurtos, "botao--escuro") : ""}${botao(T.cortes, j.corte)}</div>`;
  }
}).catch(() => { $("nome").textContent = T.nome; $("texto").textContent = T.falhou; });
