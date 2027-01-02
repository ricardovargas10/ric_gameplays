// O que foi ao ar na Twitch: o programa anota o jogo enquanto a live acontece, e as gravações completam o que foi feito com ele fechado.
// O site usa isso para mostrar os dias que já passaram; os próximos dias continuam vindo da Agenda do Notion.
// Sem acesso à internet aqui, para poder ser testado sozinho: node testes/lives.mjs
const MIN = 60000, DIA = 86400000;
const PAUSA = 90 * MIN;   // queda ou pausa menor que isso: é a mesma live
const CURTA = 20 * MIN;   // transmissão mais curta que isso (teste, engano) não entra
export const JANELA = 8 * DIA; // o site só usa os últimos 7 dias
const conversa = n => /^(just chatting|só na conversa|so na conversa|irl)$/i.test(n || "");

/* "8h0m50s" -> milissegundos */
export function duracao(t) {
  const [, h = 0, m = 0, s = 0] = String(t).match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/) || [];
  return ((+h * 60 + +m) * 60 + +s) * 1000;
}
const perto = (reg, inicio) => Object.keys(reg).find(k => Math.abs(reg[k].inicio - inicio) < 10 * MIN);

/* live no ar agora: soma o tempo desde a última anotação no jogo que está na tela */
export function anotar(reg, s, agora = Date.now(), maximo = 5 * MIN) {
  const inicio = Date.parse(s.started_at), id = reg[s.id] ? s.id : perto(reg, inicio) || s.id, l = (reg[id] ||= { inicio, fim: inicio, titulo: "", jogos: {} });
  const passou = Math.min(maximo, Math.max(0, agora - Math.max(l.visto || inicio, inicio)));
  if (s.game_name) l.jogos[s.game_name] = (l.jogos[s.game_name] || 0) + passou;
  Object.assign(l, { titulo: s.title || l.titulo, fim: Math.max(l.fim, agora), visto: agora });
}
/* gravações da Twitch: começo, duração e título certos, mesmo se o programa estava fechado */
export function juntarGravacoes(reg, videos, agora = Date.now()) {
  for (const id of Object.keys(reg)) if (reg[id].fim < agora - JANELA) delete reg[id]; // as antigas não são mais usadas
  for (const v of videos) {
    const inicio = Date.parse(v.created_at), fim = inicio + duracao(v.duration);
    if (fim < agora - JANELA) continue;
    const id = (v.stream_id && reg[v.stream_id] && v.stream_id) || perto(reg, inicio) || v.stream_id || "v" + v.id;
    const l = (reg[id] ||= { inicio, fim, titulo: "", jogos: {} });
    Object.assign(l, { inicio, fim: Math.max(fim, l.visto || 0), titulo: v.title || l.titulo });
  }
}
/* uma linha por live: junta as partes, tira as curtas e escolhe o jogo que ficou mais tempo no ar */
export function resumo(reg, agora = Date.now()) {
  const grupos = [];
  for (const l of Object.values(reg).sort((a, b) => a.inicio - b.inicio)) {
    const g = grupos.at(-1);
    if (g && l.inicio - g.fim < PAUSA) {
      g.noAr += l.fim - l.inicio; g.fim = Math.max(g.fim, l.fim); g.titulo = l.titulo || g.titulo;
      for (const [n, t] of Object.entries(l.jogos)) g.jogos[n] = (g.jogos[n] || 0) + t;
    } else grupos.push({ inicio: l.inicio, fim: l.fim, noAr: l.fim - l.inicio, titulo: l.titulo, jogos: { ...l.jogos } });
  }
  return grupos.filter(g => g.noAr >= CURTA && g.inicio > agora - JANELA).map(g => {
    const ordem = Object.entries(g.jogos).sort((a, b) => b[1] - a[1]), jogo = ordem.find(([n, t]) => !conversa(n) && t >= 10 * MIN)?.[0] || "";
    return { inicio: new Date(g.inicio).toISOString(), fim: new Date(g.fim).toISOString(), jogo, titulo: g.titulo };
  });
}
