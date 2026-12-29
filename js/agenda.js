// Peças da agenda usadas na Início e na página Agenda: busca a programação, desenha a semana e as próximas lives.
import { esc } from "./componentes.js";
import { capaHTML } from "./util.js";
import { lerCalendario, livesEntre, livesDoDia, domingoDaSemana, diaBR, mesmoJogo } from "./agenda-dados.js";

const DIA = 86400000;
const NOMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const fmt = (d, o) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...o }).format(d);
export const hora = d => fmt(d, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).replace(/^0/, "").replace(":00", "h").replace(":", "h");
const diaMes = d => fmt(d, { day: "2-digit", month: "2-digit" });

/* null = a programação não carregou (diferente de lista vazia) */
export async function buscarAgenda() {
  try {
    const r = await fetch("/api/agenda.php");
    const t = r.ok ? await r.text() : "";
    return t.startsWith("BEGIN:VCALENDAR") ? lerCalendario(t) : null;
  } catch { return null; }
}

const capaDoJogo = (live, jogos) => live.capa || jogos.find(j => mesmoJogo(j.nome, live.jogo))?.capa || "";
const nomeDaLive = l => (l.jogo && !/^(just chatting|só na conversa)$/i.test(l.jogo) ? l.jogo : l.titulo) || "Live";

/* "Hoje", "Amanhã" ou "Em 3 dias" */
function emQuanto(d) {
  const dias = Math.round((new Date(diaBR(d)) - new Date(diaBR(new Date()))) / DIA);
  return dias <= 0 ? "Hoje" : dias === 1 ? "Amanhã" : `Em ${dias} dias`;
}
/* a próxima live marcada em uma frase, para a abertura; sem nenhuma marcada, vazio */
export function fraseProxima(eventos) {
  const agora = new Date();
  const l = livesEntre(eventos || [], agora, new Date(+agora + 60 * DIA))[0];
  if (!l) return "";
  const falta = emQuanto(l.inicio);
  const dia = /^Em /.test(falta) ? `${fmt(l.inicio, { weekday: "long" })}, ${diaMes(l.inicio)}` : falta.toLowerCase();
  return `<strong>Próxima live:</strong> ${esc(nomeDaLive(l))}, ${dia}, às ${hora(l.inicio)}`;
}

/* título da semana: "28 de dezembro a 3 de janeiro" */
export function periodo(inicio) {
  const dia = d => fmt(d, { day: "numeric", month: "long" });
  const fim = new Date(+inicio + 6 * DIA), mes = d => fmt(d, { month: "long" });
  return `${mes(inicio) === mes(fim) ? fmt(inicio, { day: "numeric" }) : dia(inicio)} a ${dia(fim)}`;
}

/* semana em 7 colunas, de domingo a sábado, só com as lives marcadas; pular = quantas semanas para a frente ou para trás.
   Devolve { inicio, quantas }. */
export function desenharSemana(caixa, eventos, jogos, pular = 0) {
  const inicio = new Date(+domingoDaSemana(new Date()) + pular * 7 * DIA);
  const hoje = diaBR(new Date());
  let quantas = 0;
  caixa.innerHTML = NOMES.map((nome, i) => {
    const d = new Date(+inicio + i * DIA), chave = diaBR(d);
    const lives = livesDoDia(eventos, d);
    quantas += lives.length;
    return `<li class="dia${chave === hoje ? " dia--hoje" : ""}${lives.length ? "" : " dia--sem"}">
      <p class="dia-topo"><b>${nome}</b><span>${chave === hoje ? "Hoje" : diaMes(d)}</span><span class="dia-num" aria-hidden="true">${chave.slice(8)}</span></p>
      ${lives.map(l => `<div class="dia-live">${capaDoJogo(l, jogos) ? capaHTML(capaDoJogo(l, jogos), nomeDaLive(l)) : ""}<strong>${esc(nomeDaLive(l))}</strong><span>${hora(l.inicio)}</span></div>`).join("")}
    </li>`;
  }).join("");
  return { inicio, quantas };
}
