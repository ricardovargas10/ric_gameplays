// Teste da versão em inglês: node testes/traducao.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
// traduzir.js mexe na página quando abre: no teste, a página é de mentira
globalThis.document = { readyState: "loading", addEventListener() {} };
globalThis.NodeFilter = { SHOW_TEXT: 4 };
const { traduzir } = await import("../public/js/traduzir.js");
const { TEXTOS } = await import("../public/js/textos-en.js");
const casos = {
  "Sexta, 8 de janeiro, às 21h": "Friday, January 8, 9 pm", "Sexta, 08/01, às 21h": "Friday, Jan 8, 9 pm", "19h": "7 pm", "21h, na Twitch": "9 pm, on Twitch", "Hoje. Live às 19h e CineRic às 21h, na Twitch": "Today. Stream at 7 pm, CineRic at 9 pm, on Twitch",
  "27 de dezembro a 2 de janeiro": "December 27 to January 2", "De 3 a 9 de janeiro": "From January 3 to 9", "faltam 6 dias e 10 horas": "6 days and 10 hours to go", "falta 1 hora e 1 minuto": "1 hour and 1 minute to go",
  "Faltam 12 votos": "12 votes to go", "9 votos, na frente": "9 votes, in the lead", "1 voto": "1 vote", "Terror/Drama": "Horror/Drama", "Tiro, RPG": "Shooter, RPG", "2025 · 2h17min · Terror, Drama, Ação": "2025 · 2h17min · Horror, Drama, Action", "CineRic: react de Pecadores": "CineRic: Sinners reaction",
  "O Ric zerou Stray. Assista à campanha completa em 3 episódios no YouTube.": "Ric finished Stray. Watch the full playthrough in 3 episodes on YouTube.", "O Ric joga R.E.P.O. de vez em quando nas lives. Assista ao vídeo no YouTube e apareça na próxima live.": "Ric plays R.E.P.O. on stream now and then. Watch the video on YouTube and show up for the next stream.",
  "Quer ver o Ric jogando GTA V? Peça no Discord para ele entrar na próxima votação.": "Want to see Ric play GTA V? Ask on Discord for it to join the next vote.", "9 votos, na frente. O jogo que alcançar 80 votos garante lugar nas próximas lives.": "9 votes, in the lead. The first game to reach 80 votes gets a spot in the next streams."
};
for (const [pt, en] of Object.entries(casos)) assert.equal(traduzir(pt), en, pt);
assert.equal(traduzir("Fui para Ipanema!"), null); // título de vídeo continua como está no YouTube
// texto fixo novo nas páginas precisa de tradução: confere os títulos, frases e botões que estão no HTML
const soltos = [], semTraducao = /^(Ric Gameplays|Ric Lives|Ricardo Carvalho|Discord|Spotify|Cinefy|CineRic|Google|Hostinger|Twitch|YouTube|Instagram|TikTok|Threads|Twitter\/X|WhatsApp|ric_gameplays|YouTube \w+|@.*|\W*|.*@.*|[\w./]+\.(?:gg|com)[\w./]*|Ric|React)$/;
for (const f of fs.readdirSync(new URL("../public", import.meta.url)).filter(f => f.endsWith(".html") && !["telao.html", "frequentes.html"].includes(f))) {
  const html = fs.readFileSync(new URL("../public/" + f, import.meta.url), "utf8").replace(/<(script|style|svg)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, "").replace(/^[\s\S]*?<body[^>]*>/, "");
  for (const [, t] of html.matchAll(/>([^<>]+)</g)) { const x = t.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(); if (/[a-zà-ú]{2}/i.test(x) && !semTraducao.test(x) && traduzir(x) == null) soltos.push(f + ": " + x); }
}
assert.deepEqual(soltos, []);
assert.ok(Object.keys(TEXTOS).length > 300);
console.log("tradução: tudo certo");
