// Teste do calendário do passado (o que foi ao ar na Twitch): node testes/lives.mjs
import assert from "node:assert/strict";
import { duracao, anotar, juntarGravacoes, resumo } from "../lib/lives.js";
const em = t => Date.parse(t + "-03:00"), agora = em("2027-01-02T12:00:00");
assert.equal(duracao("8h0m50s"), 28850000);
assert.equal(duracao("14m38s"), 878000);
// o jogo que ficou mais tempo no ar dá nome à live; conversa não conta
const reg = {}, s = (jogo, t) => anotar(reg, { id: "s1", started_at: "2027-01-01T22:00:00Z", game_name: jogo, title: "Hoje tem" }, em(t));
for (let m = 2; m <= 60; m += 2) s("Just Chatting", `2027-01-01T19:${String(m % 60).padStart(2, "0")}:00`.replace("19:00", "20:00"));
for (let m = 2; m <= 40; m += 2) s("PEAK", `2027-01-01T20:${String(m).padStart(2, "0")}:00`);
for (let m = 42; m <= 58; m += 2) s("ROBLOX", `2027-01-01T20:${m}:00`);
assert.equal(Math.round(reg.s1.jogos.PEAK / 60000), 40);
assert.equal(resumo(reg, agora)[0].jogo, "PEAK");
// a gravação da mesma live acerta o começo e o fim, sem criar outra
juntarGravacoes(reg, [{ id: "9", stream_id: "s1", created_at: "2027-01-01T22:00:05Z", duration: "3h0m0s", title: "Hoje tem" }], agora);
assert.equal(Object.keys(reg).length, 1);
assert.equal(resumo(reg, agora)[0].fim, "2027-01-02T01:00:05.000Z");
// programa fechado: a live aparece pela gravação, sem jogo; transmissão de teste não entra; partes com pausa curta viram uma live
juntarGravacoes(reg, [
  { id: "1", stream_id: "a", created_at: "2026-12-27T16:53:16Z", duration: "2h23m11s", title: "domingos" }, { id: "2", stream_id: "b", created_at: "2026-12-27T19:25:28Z", duration: "2h17m30s", title: "domingos" },
  { id: "3", stream_id: "c", created_at: "2026-12-30T04:58:26Z", duration: "14m38s", title: "editando um postzinho" }, { id: "4", stream_id: "d", created_at: "2026-11-01T22:00:00Z", duration: "3h", title: "antiga" }], agora);
assert.ok(!reg.d); // antiga demais: nem guarda
assert.deepEqual(resumo(reg, agora).map(l => [l.inicio.slice(0, 16), l.jogo]), [["2026-12-27T16:53", ""], ["2027-01-01T22:00", "PEAK"]]);
console.log("lives: tudo certo");
