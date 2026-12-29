// Peças da agenda usadas na Início e na página Agenda: a tira da semana, as próximas lives e o calendário.
import { esc } from "./componentes.js";
import { lerCalendario, livesEntre, livesDoDia, domingoDaSemana, diaBR, mesmoJogo } from "./agenda-dados.js";
import { linkDe, nomeDe } from "./pecas.js";

const DIA = 86400000;
const NOMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const fmt = (d, o) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...o }).format(d);
export const hora = d => fmt(d, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).replace(/^0/, "").replace(":00", "h").replace(":", "h");

/* null = a programação não carregou (diferente de lista vazia) */
export async function buscarAgenda() {
  try {
    const r = await fetch("/api/agenda.php");
    const t = r.ok ? await r.text() : "";
    return t.startsWith("BEGIN:VCALENDAR") ? lerCalendario(t) : null;
  } catch { return null; }
}

/* o que aparece de uma live: nome, imagem e a página do jogo, quando ele está na lista do canal */
function dadosDaLive(l, jogos) {
  const conversa = /^(just chatting|só na conversa)$/i.test(l.jogo), j = !conversa && l.jogo && jogos.find(x => mesmoJogo(x.nome, l.jogo));
  let nome = (!conversa && l.jogo) || l.titulo || "Live";
  if (nome === nome.toUpperCase() && !l.jogo) nome = nome[0] + nome.slice(1).toLowerCase(); // "LIVE DE VIRADA DE ANO"
  return { nome: j ? nomeDe(j) : esc(nome), link: j ? linkDe(j) : "", imagem: l.capa || j?.capa || "/img/ric-live.webp" };
}
const mini = (l, cls = "") => `<span class="mini ${cls}"><img src="${esc(l.imagem)}" alt="" loading="lazy"></span>`;
const maiuscula = t => t[0].toUpperCase() + t.slice(1);
/* "Hoje", "Amanhã" ou "Sexta, 1 de janeiro" */
function dia(d) {
  const n = Math.round((new Date(diaBR(d)) - new Date(diaBR(new Date()))) / DIA);
  return n === 0 ? "Hoje" : n === 1 ? "Amanhã" : maiuscula(fmt(d, { weekday: "long" }).split("-")[0]) + ", " + fmt(d, { day: "numeric", month: "long" });
}
/* as próximas lives marcadas, da mais perto para a mais longe */
export const proximas = (eventos, n) => { const agora = new Date(); return livesEntre(eventos || [], new Date(+agora - 5 * 3600000), new Date(+agora + 21 * DIA)).slice(0, n); };
export const listaProximas = (lives, jogos) => lives.map(v => {
  const l = dadosDaLive(v, jogos), tag = l.link ? "a" : "div";
  return `<li><${tag} class="live"${l.link ? ` href="${l.link}"` : ""}>${mini(l, "mini--peq")}<span><b>${l.nome}</b><span class="mut">${dia(v.inicio)}</span></span><span>${hora(v.inicio)}</span></${tag}></li>`;
}).join("");
/* "amanhã, às 19h" para a próxima live marcada de um jogo; vazio se não houver */
export function proximaDoJogo(eventos, nome) {
  const v = proximas(eventos, 60).find(l => mesmoJogo(l.jogo, nome)), d = v && dia(v.inicio);
  return v ? `${/^(Hoje|Amanhã)$/.test(d) ? d.toLowerCase() : d[0].toLowerCase() + d.slice(1)}, às ${hora(v.inicio)}` : "";
}
/* cartão grande da próxima live */
export function cartaoProxima(v, jogos, twitch) {
  const l = dadosDaLive(v, jogos);
  return `<div class="cena"><img src="${esc(l.imagem)}" alt=""></div><div class="video-pe" style="align-items: flex-end"><div><p class="rotulo">Próxima live</p><h2 class="n" style="margin-top: 4px">${l.nome}</h2><p class="mut">${dia(v.inicio)}, às ${hora(v.inicio)}</p></div><a class="botao botao--escuro" href="${twitch}" target="_blank" rel="noopener">Assista na Twitch</a></div>`;
}

/* "27 de dezembro a 2 de janeiro" */
export function periodo(inicio) {
  const dia = d => fmt(d, { day: "numeric", month: "long" }), mes = d => fmt(d, { month: "long" }), fim = new Date(+inicio + 6 * DIA);
  return `${mes(inicio) === mes(fim) ? fmt(inicio, { day: "numeric" }) : dia(inicio)} a ${dia(fim)}`;
}

/* semana de domingo a sábado, só com as lives marcadas; pular = quantas semanas para a frente ou para trás */
export function semana(eventos, pular = 0) {
  const inicio = new Date(+domingoDaSemana(new Date()) + pular * 7 * DIA), hoje = diaBR(new Date());
  const dias = NOMES.map((nome, i) => { const d = new Date(+inicio + i * DIA), chave = diaBR(d); return { nome, numero: +chave.slice(8), hoje: chave === hoje, lives: livesDoDia(eventos || [], d) }; });
  return { inicio, dias, quantas: dias.reduce((n, x) => n + x.lives.length, 0) };
}
const classe = x => `${x.lives.length ? "tem" : ""}${x.hoje ? " hoje" : ""}`;
/* sete dias em uma tira pequena (Início) */
export const tira = dias => dias.map(x => `<li class="${classe(x)}"><span>${x.nome}</span><b>${x.numero}</b></li>`).join("");
/* calendário em sete colunas, com imagem, nome e horário de cada live (Agenda) */
export const calendario = (dias, jogos) => dias.map(x => `<li class="${classe(x)}"><p class="dia">${x.hoje ? "Hoje" : x.nome} <b>${x.numero}</b></p>${x.lives.map(v => {
  const l = dadosDaLive(v, jogos), tag = l.link ? "a" : "div";
  return `<${tag} class="evento"${l.link ? ` href="${l.link}"` : ""}>${mini(l)}<b>${l.nome}</b><span class="mut s">${hora(v.inicio)}</span></${tag}>`;
}).join("")}</li>`).join("");
