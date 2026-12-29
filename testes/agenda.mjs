// Teste da leitura da programação da Twitch: node testes/agenda.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { lerCalendario, livesEntre, segundaDaSemana, domingoDaSemana, diaBR, livesDoDia, mesmoJogo, jogoDaGravacao } from "../public/js/agenda-dados.js";
const ics = `BEGIN:VCALENDAR
BEGIN:VEVENT
UID:a
DTSTART;TZID=/America/Sao_Paulo:20261202T204500
DTEND;TZID=/America/Sao_Paulo:20261203T000000
SUMMARY:INTER x CRUZEIRO | Acompanhando\\, ao
  vivo
CATEGORIES:Just Chatting
END:VEVENT
BEGIN:VEVENT
UID:b
DTSTART;TZID=/America/Sao_Paulo:20261209T190000
DTEND;TZID=/America/Sao_Paulo:20261209T230000
RRULE:FREQ=WEEKLY;BYDAY=WE
EXDATE;TZID=/America/Sao_Paulo:20261216T190000
SUMMARY:Série
CATEGORIES:Horizon Forbidden West
END:VEVENT
BEGIN:VEVENT
UID:c
DTSTART:20270103T220000Z
DTEND:20270104T020000Z
SUMMARY:Hytale (a confirmar)
END:VEVENT
END:VCALENDAR`.replace(/\n/g, "\r\n");
const ev = lerCalendario(ics);
assert.equal(ev.length, 3);
assert.equal(ev[0].titulo, "INTER x CRUZEIRO | Acompanhando, ao vivo");
const seg = segundaDaSemana(new Date("2026-12-29T12:00:00-03:00"));
assert.equal(diaBR(seg), "2026-12-28");
assert.equal(diaBR(segundaDaSemana(new Date("2027-01-03T23:30:00-03:00"))), "2026-12-28"); // domingo à noite ainda é a mesma semana
assert.equal(diaBR(domingoDaSemana(new Date("2026-12-29T12:00:00-03:00"))), "2026-12-27");
assert.equal(diaBR(domingoDaSemana(new Date("2026-12-27T00:30:00-03:00"))), "2026-12-27"); // domingo abre a semana
assert.equal(diaBR(domingoDaSemana(new Date("2027-01-02T23:30:00-03:00"))), "2026-12-27"); // sábado fecha
const semana = livesEntre(ev, seg, new Date(+seg + 7 * 86400000));
assert.deepEqual(semana.map(l => l.inicio.toISOString()), ["2026-12-30T22:00:00.000Z", "2027-01-03T22:00:00.000Z"]);
const s16 = new Date("2026-12-14T00:00:00-03:00");
assert.equal(livesEntre(ev, s16, new Date(+s16 + 7 * 86400000)).length, 0); // semana cancelada na Twitch
assert.ok(mesmoJogo("Horizon: Forbbiden West", "Horizon Forbidden West"));
assert.ok(mesmoJogo("R.E.P.O.", "REPO"));
assert.ok(!mesmoJogo("The Witcher 2", "The Witcher 3"));
assert.ok(!mesmoJogo("The Last of Us Part I", "The Last of Us Part II"));
assert.ok(!mesmoJogo("Horizon: Zero Dawn", "Horizon Forbidden West"));
assert.ok(mesmoJogo("The Last of Us - Parte 1", "The Last Of Us - Part I"));
assert.ok(!mesmoJogo("The Last of Us - Parte 1", "The Last Of Us - Part II"));
assert.ok(!mesmoJogo("GTA V", "GTA VI"));
// só aparece live marcada; dia sem marcação fica vazio
const dia = d => new Date(d + "T12:00:00-03:00");
assert.equal(livesDoDia([], dia("2026-12-29")).length, 0);
assert.equal(livesDoDia(ev, dia("2026-12-29")).length, 0);
assert.equal(livesDoDia(ev, dia("2026-12-30"))[0].jogo, "Horizon Forbidden West");
// formato que api/agenda.php monta a partir do Notion (UTC, live sem jogo só com título)
const doNotion = lerCalendario(fs.readFileSync(new URL("./agenda-exemplo.ics", import.meta.url), "utf8"));
assert.deepEqual(["2026-12-30", "2027-01-01", "2027-01-02"].map(d => livesDoDia(doNotion, dia(d)).map(l => [l.jogo, l.titulo])),
  [[["", "Live da tarde com convidados"], ["Horizon Forbidden West", "Horizon Forbidden West"]], // duas no mesmo dia: a mais cedo primeiro
    [["", "React com o chat, ao vivo"]], [["R.E.P.O.", "R.E.P.O."]]]);
// sessão de cinema: o nome do filme e a capa vêm da lista de filmes
const filme = lerCalendario("BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART:20261231T220000Z\r\nSUMMARY:Eduardo & Mônica\r\nX-CAPA:https://x.com/a.png?b=1&c=2:3\r\nEND:VEVENT\r\nEND:VCALENDAR");
assert.deepEqual(livesDoDia(filme, dia("2026-12-31")).map(l => [l.titulo, l.jogo, l.capa]), [["Eduardo & Mônica", "", "https://x.com/a.png?b=1&c=2:3"]]);
// jogo de cada gravação: pelo número da live, depois pela data; sem live marcada, vazio
const marcadas = lerCalendario(`BEGIN:VCALENDAR
BEGIN:VEVENT
UID:g1
DTSTART:20270104T220000Z
SUMMARY:LIVE 001/27
CATEGORIES:ROBLOX
END:VEVENT
BEGIN:VEVENT
UID:g2
DTSTART:20270105T220000Z
SUMMARY:Live
CATEGORIES:Hytale
END:VEVENT
END:VCALENDAR`);
assert.equal(jogoDaGravacao({ titulo: "LIVE 001/2027", data: "2027-01-05T03:10:00Z" }, marcadas), "ROBLOX");
assert.equal(jogoDaGravacao({ titulo: "LIVE 002/2027", data: "2027-01-06T02:40:00Z" }, marcadas), "Hytale"); // sem número na agenda, vale a data
assert.equal(jogoDaGravacao({ titulo: "LIVE 106/2026", data: "2026-12-27T19:35:27Z" }, marcadas), "");
console.log("agenda: tudo certo");
