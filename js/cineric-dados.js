// CineRic: transforma o que vem do Notion (api/cineric.php) em noites, mês temático e histórico.
// Sem acesso à página, para poder ser testado sozinho: node testes/cineric.mjs
// Regras: a data do filme vem da Agenda; o tipo da noite vem da base CineRic, na linha que tem o mesmo filme; o filme começa às 21h de Brasília.
import { diaBR } from "./agenda-dados.js";

const HORA = 3600000, DIA = 24 * HORA;
const DURACAO = 5 * HORA; // filme e conversa: até aqui a noite ainda conta como "hoje"
const as21 = dia => new Date(dia + "T21:00:00-03:00");
const ehSexta = d => new Date(diaBR(d) + "T12:00:00Z").getUTCDay() === 5;

export function inicioDoFilme(data) {
  if (data.length <= 10) return as21(data);
  return new Date(Math.max(as21(diaBR(new Date(data))), new Date(data))); // live marcada para mais tarde que 21h: vale o horário dela
}
/* o nome público de cada tipo de noite; Grátis, Combo e Avulso só existem no Notion */
export function rotulo(s) {
  if (!s) return "";
  if (s.tipo === "Grátis") return "Indicação do Ric";
  if (s.tipo === "Combo") return s.nome;
  if (s.tipo === "Avulso") return s.pedidoPor ? `Pedido de ${s.pedidoPor}` : "Pedido da comunidade";
  return "";
}
/* todas as noites com filme marcado na Agenda, em ordem */
export function noites(d) {
  return (d?.agenda || []).map(a => {
    const filme = d.filmes?.[a.filme], dia = a.data.slice(0, 10), dela = (d.sessoes || []).filter(s => s.filmes.includes(a.filme));
    const sessao = dela.find(s => s.data?.slice(0, 10) === dia) || dela[0] || null;
    return filme && { inicio: inicioDoFilme(a.data), filme, sessao, rotulo: rotulo(sessao) };
  }).filter(Boolean).sort((a, b) => a.inicio - b.inicio);
}
/* as próximas sextas, com ou sem filme, mais os filmes marcados em outros dias */
export function proximasNoites(d, agora = new Date(), sextas = 5) {
  const vale = n => +n.inicio + DURACAO > +agora, todas = noites(d).filter(vale), lista = todas.filter(n => !ehSexta(n.inicio));
  let dia = new Date(diaBR(new Date(+agora - DURACAO)) + "T12:00:00-03:00"); // de madrugada ainda vale a noite de sexta
  for (let n = 0; n < sextas; dia = new Date(+dia + DIA)) {
    if (!ehSexta(dia)) continue;
    const vaga = { inicio: as21(diaBR(dia)), filme: null, sessao: null, rotulo: "" };
    if (!vale(vaga)) continue;
    lista.push(...(todas.filter(x => diaBR(x.inicio) === diaBR(dia)).length ? todas.filter(x => diaBR(x.inicio) === diaBR(dia)) : [vaga]));
    n++;
  }
  return lista.sort((a, b) => a.inicio - b.inicio);
}
/* a noite que está acontecendo: depois das 21h e com a live no ar */
export const noiteNoAr = (proxima, online, agora = new Date()) => !!(online && proxima && agora >= proxima.inicio && +agora < +proxima.inicio + DURACAO);
/* só existe um mês temático por vez; cada filme com a data da Agenda ou, sem ela, a sexta correspondente */
export function mesTematico(d, agora = new Date()) {
  const s = (d?.sessoes || []).find(x => x.tipo === "Combo" && x.status !== "Concluído");
  if (!s) return null;
  const datas = noites(d).filter(n => n.sessao?.id === s.id);
  const filmes = s.filmes.map((id, i) => {
    const marcada = datas.find(n => n.filme.id === id)?.inicio;
    return { filme: d.filmes?.[id], inicio: marcada || (s.data ? new Date(+as21(s.data.slice(0, 10)) + i * 7 * DIA) : null) };
  }).filter(x => x.filme).sort((a, b) => (a.inicio || 0) - (b.inicio || 0)).map(x => ({ ...x, visto: !!x.inicio && +x.inicio + DURACAO < +agora }));
  return { ...s, filmes, daSemana: filmes.find(x => !x.visto) || null };
}
/* o que já passou, do mais novo para o mais antigo */
export const jaVistos = (d, agora = new Date()) => noites(d).filter(n => +n.inicio + DURACAO < +agora).reverse();
/* na votação ficam só os filmes que ainda não entraram na Agenda */
export const naVotacao = (opcoes, d) => { const marcados = new Set((d?.agenda || []).map(a => a.filme)); return opcoes.filter(f => !marcados.has(f.id)); };

/* "faltam 6 dias e 10 horas", "faltam 3 horas e 20 minutos" */
export function contagem(inicio, agora = new Date()) {
  const min = Math.max(0, Math.ceil((inicio - agora) / 60000)), d = Math.floor(min / 1440), h = Math.floor(min / 60) % 24, m = min % 60;
  const p = (n, um, varios) => (n ? `${n} ${n === 1 ? um : varios}` : ""), partes = (d ? [p(d, "dia", "dias"), p(h, "hora", "horas")] : [p(h, "hora", "horas"), p(m, "minuto", "minutos")]).filter(Boolean);
  const n = Number(partes[0]?.split(" ")[0] || 0);
  return partes.length ? `${n === 1 ? "falta" : "faltam"} ${partes.join(" e ")}` : "";
}
const fmt = (d, o) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...o }).format(d);
export const horaDe = d => fmt(d, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).replace(/^0/, "").replace(":00", "h").replace(":", "h");
export const semanaDe = d => fmt(d, { weekday: "long" }).split("-")[0].replace(/^./, c => c.toUpperCase());
export const diaMes = d => fmt(d, { day: "2-digit", month: "2-digit" });
export const diaLongo = d => fmt(d, { day: "numeric", month: "long" });
