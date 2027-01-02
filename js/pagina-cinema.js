// CineRic (/cinema): o ingresso da próxima noite, as próximas sextas, o filme da semana, o mês temático, a votação e o Cinefy.
// As noites e os filmes vêm do Notion (api/cineric.php); os votos vêm do placar; a meta vem do Incentive.
import { conectar } from "./ao-vivo.js";
import { CANAL, esc } from "./componentes.js";
import { atualizadoEm } from "./util.js";
import { criarOpcoes, desenharVotos } from "./opcoes.js";
import { cena, nomeDe, aoMudar, pontosVotos } from "./pecas.js";
import { mesmoJogo } from "./agenda-dados.js";
import { buscarMetas } from "./metas.js";
import { proximasNoites, noiteNoAr, mesTematico, jaVistos, naVotacao, horaDe, semanaDe, diaLongo } from "./cineric-dados.js";
import { ingresso } from "./ingresso.js";

const $ = id => document.getElementById(id), lista = criarOpcoes($("opcoes"), "Filme");
const idVideo = url => String(url || "").match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/)?.[1];
const botao = (texto, url, cls = "") => `<a class="botao ${cls}" href="${esc(url)}" target="_blank" rel="noopener">${texto}</a>`;
const quando = d => `${semanaDe(d)}, ${diaLongo(d)}`;
let dados, falhou = false, online = false, metas = [], opcoes = [], ultimos = [];

/* ---------- topo: ingresso e live no ar ---------- */
function desenharTopo() {
  const [n] = proximasNoites(dados), noAr = noiteNoAr(n, online);
  $("ingresso").innerHTML = ingresso(n, { noAr, semDados: !dados });
  $("vivo").hidden = !noAr;
  $("live").textContent = noAr ? "Assista na Twitch" : "Vem pra live";
  $("live").classList.toggle("no-ar", noAr);
}

/* ---------- próximos reacts ---------- */
const vazia = '<span class="cena-vaga"><span class="cine-logo" aria-hidden="true"></span></span>';
const desenharNoites = aoMudar(noites => {
  $("noites").innerHTML = noites.map(n => `<li class="noite${n.filme ? "" : " noite--vaga"}"><div class="cena">${n.filme ? cena(n.filme) : vazia}</div><div><p class="mut s">${quando(n.inicio)}, às ${horaDe(n.inicio)}</p><h3 class="m">${n.filme ? nomeDe(n.filme) : dados ? "React a confirmar" : "CineRic"}</h3>${n.rotulo ? `<p class="mut s">${esc(n.rotulo)}</p>` : ""}</div></li>`).join("");
  $("semNotion").hidden = !falhou;
});

/* ---------- react da semana ---------- */
const desenharFilme = aoMudar(n => {
  $("secFilme").hidden = !n;
  if (!n) return;
  const f = n.filme, trailer = idVideo(f.trailer);
  $("filme").innerHTML = `
    ${trailer ? `<button type="button" class="cena cena--solta" id="trailer" aria-label="Assista ao trailer de ${esc(f.nome)}">${cena(f, "grande")}<span class="toca"></span></button>` : `<div class="cena cena--solta">${cena(f, "grande")}</div>`}
    <div><p class="rotulo">${quando(n.inicio)}, às ${horaDe(n.inicio)}</p><h3 class="g">${nomeDe(f)}</h3><p class="mut">${esc([f.ano, f.duracao, (f.generos || []).join(", ")].filter(Boolean).join(" · "))}</p>${f.sinopse ? `<p class="sinopse">${esc(f.sinopse)}</p>` : ""}
    <div class="botoes">${trailer ? '<button type="button" class="botao botao--escuro" id="verTrailer">Veja o trailer</button>' : ""}${f.imdb ? botao("Veja no IMDb", f.imdb) : ""}</div></div>`;
  const abrir = () => {
    const caixa = document.createElement("div");
    caixa.className = "cena cena--solta";
    caixa.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${trailer}?autoplay=1" title="Trailer de ${esc(f.nome)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
    $("trailer")?.replaceWith(caixa);
    $("verTrailer")?.remove();
  };
  $("trailer")?.addEventListener("click", abrir);
  $("verTrailer")?.addEventListener("click", abrir);
});

/* ---------- mês temático: muda conforme o Status no Notion ---------- */
const TEXTO_META = "Quando a meta bater, as próximas 4 sextas do CineRic seguem este tema. O apoio ajuda a manter as lives, e a live continua aberta para todo mundo.";
const capas = (filmes, comData) => `<ul class="capas">${filmes.map(x => `<li${x.visto ? ' class="visto"' : ""}><div class="cena">${cena(x.filme)}</div><h3 class="m">${nomeDe(x.filme)}</h3>${comData && x.inicio ? `<p class="mut s">${x.visto ? "Já teve react" : diaLongo(x.inicio)}</p>` : ""}</li>`).join("")}</ul>`;
const desenharMes = aoMudar((mes, meta) => {
  const discord = texto => botao(texto, CANAL.discord, "botao--escuro");
  const caixa = (titulo, texto, resto = "", lado = "") => `<div class="sec-topo"${resto ? "" : ' style="margin-bottom: 0"'}><div><h2 class="l">${titulo}</h2><p class="lead">${texto}</p></div>${lado}</div>${resto}`;
  if (!mes) { $("mes").innerHTML = caixa("O próximo mês temático pode começar com a sua ideia", "Terror, anime, ficção científica: mande o tema no Discord e ajude a escolher os quatro filmes.", "", discord("Mande o seu tema")); return; }
  const nome = esc(mes.nome);
  if (mes.status === "Meta aberta") {
    const parte = meta ? Math.min(1, meta.atual / meta.alvo) : null;
    $("mes").innerHTML = caixa(`Meta do canal: ${nome}`, TEXTO_META, `${capas(mes.filmes)}
      <div class="meta">${parte == null ? "" : `<div><p><b>${Math.floor(parte * 100)}%</b> da meta</p>${pontosVotos(Math.floor(parte * 40), 40, "pontos--resumo")}</div>`}<div class="botoes">${botao("Apoie a meta", meta?.url || "https://incentive.gg/ric_gameplays", "botao--principal")}</div></div>
      <p class="mut s">Os apoios não são devolvidos. A meta não tem prazo e continua aberta até bater.</p>`);
  } else if (mes.status === "Meta batida" || mes.status === "Agendado") $("mes").innerHTML = caixa(nome, "A meta bateu! Estes são os reacts das próximas sextas.", capas(mes.filmes, true));
  else if (mes.status === "Exibindo") $("mes").innerHTML = caixa(nome, mes.daSemana ? `O react desta semana é ${esc(mes.daSemana.filme.nome)}.` : "Todos os filmes deste mês já tiveram react.", capas(mes.filmes, true));
  else $("mes").innerHTML = caixa(`Próximo mês temático: ${nome}`, "A lista está sendo montada agora. Sugira um filme que combina com o tema.", mes.filmes.length ? capas(mes.filmes) : "", discord("Sugira um filme no Discord"));
  $("mes").querySelectorAll(".capas > li").forEach((li, i) => li.classList.toggle("da-semana", mes.status === "Exibindo" && mes.filmes[i] === mes.daSemana));
});

/* ---------- votação: filme que já entrou na Agenda sai sozinho ---------- */
function desenharVotacao() {
  const o = naVotacao(opcoes, dados).map(f => ({ ...f, semMeta: true }));
  lista.desenhar(o, "A próxima seleção de filmes sai em breve.");
  desenharVotos($("secVotos"), $("votos"), ultimos, o);
  $("sugira").hidden = o.length >= 2;
}

/* ---------- o que já passou ---------- */
const desenharVistos = aoMudar(vistos => {
  $("secVistos").hidden = !vistos.length;
  $("vistos").innerHTML = vistos.map(n => `<li class="noite"><div class="cena">${cena(n.filme)}</div><div><p class="mut s">${quando(n.inicio)}</p><h3 class="m">${nomeDe(n.filme)}</h3>${n.rotulo ? `<p class="mut s">${esc(n.rotulo)}</p>` : ""}${n.filme.noCinefy ? botao("Veja o react no Cinefy", CANAL.cinefy, "botao--peq") : ""}</div></li>`).join("");
});

function desenhar() {
  const agora = new Date(), noites = proximasNoites(dados, agora), semana = noites.find(n => n.filme && n.inicio - agora < 7 * 86400000), vistos = jaVistos(dados, agora), mes = mesTematico(dados, agora);
  const meta = mes && metas.find(m => mesmoJogo(m.nome.replace(/^[^:]*:\s*/, ""), mes.nome) || mesmoJogo(m.nome, mes.nome));
  desenharTopo();
  desenharNoites([noites, falhou, !!dados], noites);
  desenharFilme(semana || null, semana);
  desenharMes([mes, meta], mes, meta);
  desenharVistos(vistos, vistos);
  desenharVotacao();
}
desenhar();
const buscar = () => fetch("/api/cineric.php").then(r => (r.ok ? r.json() : Promise.reject())).then(d => { dados = d; falhou = false; }, () => { falhou = !dados; }).then(desenhar);
const verLive = () => fetch("/api/live.php").then(r => r.json()).then(l => { online = !!l.aoVivo; desenharTopo(); }).catch(() => {});
buscar(); verLive();
buscarMetas().then(l => { metas = l; desenhar(); });
setInterval(desenharTopo, 30000);
setInterval(() => { buscar(); verLive(); }, 180000);

conectar({
  aoEstado: s => {
    opcoes = s.opcoes || []; ultimos = s.ultimos || [];
    desenharVotacao();
    if (s.custo) document.querySelectorAll(".custo-voto").forEach(e => { e.textContent = s.custo; });
    $("atualizado").textContent = atualizadoEm(s.atualizado);
  },
  aoVoto: v => { if (v.lista === "cinema") lista.votar(v); }
});

/* ---------- Cinefy: o último react publicado, direto do canal ---------- */
fetch("/api/cinefy.php").then(r => r.json()).then(([v]) => {
  if (!v) return;
  const dia = v.data ? diaLongo(new Date(v.data)) : "", url = `href="${esc(v.url)}" target="_blank" rel="noopener"`;
  $("reacts").innerHTML = `<a class="cena" ${url} aria-label="Assista no Cinefy: ${esc(v.titulo)}"><img src="${esc(v.imagem)}" alt="" width="960" height="540" loading="lazy"><span class="toca"></span></a><p class="s">Último react publicado${dia ? `, em ${dia}` : ""}</p><h3 class="n"><a ${url}>${esc(v.titulo)}</a></h3>`;
}).catch(() => {});
