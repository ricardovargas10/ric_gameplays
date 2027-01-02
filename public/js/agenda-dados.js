// Lê o calendário (.ics) da agenda de lives (api/agenda.php, que vem do Notion) e devolve as lives de um período.
// Sem acesso à página, para poder ser testado sozinho: node testes/agenda.mjs
const DIA = 86400000;
const DIAS_ICS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

/* o dia (AAAA-MM-DD) em que um instante cai no horário de Brasília */
export const diaBR = d => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
/* segunda-feira da semana de uma data, à meia-noite de Brasília (o Brasil não tem horário de verão: sempre -03:00) */
export function segundaDaSemana(d) {
  const meia = new Date(diaBR(d) + "T00:00:00-03:00");
  const semana = new Date(diaBR(d) + "T12:00:00Z").getUTCDay();
  return new Date(meia - ((semana + 6) % 7) * DIA);
}

/* domingo da semana de uma data: o calendário do site vai de domingo a sábado */
export function domingoDaSemana(d) {
  const meia = new Date(diaBR(d) + "T00:00:00-03:00");
  return new Date(meia - new Date(diaBR(d) + "T12:00:00Z").getUTCDay() * DIA);
}

function data(valor) {
  const m = valor.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z?))?/);
  if (!m) return null;
  return new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4] || "00"}:${m[5] || "00"}:${m[6] || "00"}${m[7] ? "Z" : "-03:00"}`);
}
const texto = s => (s || "").replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1").trim();

export function lerCalendario(ics) {
  const linhas = ics.replace(/\r?\n[ \t]/g, "").split(/\r?\n/); // linha que começa com espaço continua a anterior
  const eventos = [];
  let e = null;
  for (const l of linhas) {
    if (l === "BEGIN:VEVENT") { e = { fora: [] }; continue; }
    if (l === "END:VEVENT") { if (e?.inicio) eventos.push(e); e = null; continue; }
    if (!e) continue;
    const m = l.match(/^([A-Z-]+)(?:;[^:]*)?:(.*)$/);
    if (!m) continue;
    const [, campo, valor] = m;
    if (campo === "UID") e.uid = valor;
    else if (campo === "DTSTART") e.inicio = data(valor);
    else if (campo === "DTEND") e.fim = data(valor);
    else if (campo === "SUMMARY") e.titulo = texto(valor);
    else if (campo === "CATEGORIES") e.jogo = texto(valor);
    else if (campo === "X-CAPA") e.capa = valor; // imagem do filme, ou a Capa do jogo no Notion
    else if (campo === "X-FILME") e.filme = texto(valor); // CineRic: o filme da noite
    else if (campo === "STATUS") e.cancelado = valor === "CANCELLED";
    else if (campo === "RECURRENCE-ID") e.troca = data(valor);
    else if (campo === "EXDATE") e.fora.push(...valor.split(",").map(v => +data(v)));
    else if (campo === "RRULE") e.regra = Object.fromEntries(valor.split(";").map(p => p.split("=")));
  }
  return eventos;
}

/* lives entre duas datas, em ordem; evento semanal aparece em cada semana */
export function livesEntre(eventos, de, ate) {
  const trocas = new Set(eventos.filter(e => e.troca).map(e => e.uid + +e.troca));
  const r = [];
  for (const e of eventos) {
    if (e.cancelado) continue;
    const duracao = e.fim ? e.fim - e.inicio : 4 * 3600000;
    const por = inicio => {
      const fim = new Date(+inicio + duracao);
      if (fim <= de || inicio >= ate || e.fora.includes(+inicio) || (!e.troca && trocas.has(e.uid + +inicio))) return;
      r.push({ inicio, fim, titulo: e.titulo || "", jogo: e.jogo || "", capa: e.capa || "", filme: e.filme || "" });
    };
    if (e.regra?.FREQ !== "WEEKLY") { por(e.inicio); continue; }
    const cada = Number(e.regra.INTERVAL || 1);
    const ultima = e.regra.UNTIL ? data(e.regra.UNTIL) : null;
    const base = segundaDaSemana(e.inicio);
    const hora = e.inicio - new Date(diaBR(e.inicio) + "T00:00:00-03:00");
    const dias = (e.regra.BYDAY || DIAS_ICS[new Date(diaBR(e.inicio) + "T12:00:00Z").getUTCDay()]).split(",").map(d => (DIAS_ICS.indexOf(d) + 6) % 7);
    let n = 0;
    for (let s = 0; +base + s * 7 * DIA < ate; s += cada) for (const d of dias.sort((a, b) => a - b)) {
      const inicio = new Date(+base + (s * 7 + d) * DIA + hora);
      if (inicio < e.inicio || (ultima && inicio > ultima)) continue;
      if (e.regra.COUNT && ++n > Number(e.regra.COUNT)) break;
      por(inicio);
    }
  }
  return r.sort((a, b) => a.inicio - b.inicio);
}

/* lives marcadas em um dia (horário de Brasília). Sem marcação, o dia fica vazio: o site não supõe live nenhuma. */
export function livesDoDia(eventos, dia) {
  const inicio = new Date(diaBR(dia) + "T00:00:00-03:00");
  return livesEntre(eventos || [], inicio, new Date(+inicio + DIA)).filter(l => l.inicio >= inicio);
}

/* o mesmo jogo escrito de jeitos parecidos ("Horizon: Forbbiden West" e "Horizon Forbidden West"), sem confundir "2" com "3" */
const ROMANOS = { i: "1", ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", x: "10" }; // "Parte 1" = "Part I"
const limpo = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f'’.]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()
  .split(" ").map(p => ROMANOS[p] || (p === "parte" ? "part" : p)).join(" ");
const numeros = s => s.split(" ").filter(p => /^\d+$/.test(p)).join(" ");
function distancia(a, b) {
  let ant = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const at = [i];
    for (let j = 1; j <= b.length; j++) at[j] = Math.min(ant[j] + 1, at[j - 1] + 1, ant[j - 1] + (a[i - 1] !== b[j - 1]));
    ant = at;
  }
  return ant[b.length];
}
/* qual jogo foi jogado em uma gravação: primeiro pelo número da live ("LIVE 001/27"), depois pela última live marcada
   nas 16 horas antes da publicação. Sem live marcada na agenda, vazio. */
export function jogoDaGravacao(v, eventos) {
  const fim = new Date(v.data), numero = t => t?.match(/(\d{1,4})\s*\/\s*(?:20)?(\d\d)\b/)?.slice(1).map(Number).join("/");
  const lives = livesEntre(eventos || [], new Date(+fim - 3 * DIA), new Date(+fim + DIA)).filter(l => !l.filme), n = numero(v.titulo);
  const live = (n && lives.find(l => numero(l.titulo) === n)) || lives.filter(l => l.inicio <= fim && fim - l.inicio < 16 * 3600000).at(-1);
  return live && !/^(just chatting|só na conversa)$/i.test(live.jogo) ? live.jogo : "";
}

export function mesmoJogo(a, b) {
  const x = limpo(a), y = limpo(b);
  if (!x || !y) return false;
  return x === y || (Math.min(x.length, y.length) > 8 && numeros(x) === numeros(y) && distancia(x, y) <= 2);
}
