// Teste das regras do CineRic: node testes/cineric.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { noites, proximasNoites, noiteNoAr, mesTematico, jaVistos, naVotacao, contagem, inicioDoFilme } from "../public/js/cineric-dados.js";
import { diaBR, lerCalendario, livesDoDia, jogoDaGravacao } from "../public/js/agenda-dados.js";
const d = JSON.parse(fs.readFileSync(new URL("./cineric-exemplo.json", import.meta.url), "utf8")), em = t => new Date(t + "-03:00");

// o filme começa às 21h; live marcada para mais tarde empurra o filme
assert.equal(inicioDoFilme("2027-01-08").toISOString(), "2027-01-09T00:00:00.000Z");
assert.equal(inicioDoFilme("2027-01-08T22:30:00-03:00").toISOString(), "2027-01-09T01:30:00.000Z");
// nomes públicos dos tipos
assert.deepEqual(noites(d).map(n => [n.filme.nome, n.rotulo]), [["Pecadores", "Indicação do Ric"], ["Sociedade da neve", "Pedido de Max"]]);
// cinco sextas, mais o pedido de terça; sexta sem filme aparece vazia
const agora = em("2027-01-02T12:00:00"), p = proximasNoites(d, agora);
assert.deepEqual(p.map(n => [diaBR(n.inicio), n.filme?.nome || ""]), [["2027-01-08", "Pecadores"], ["2027-01-12", "Sociedade da neve"], ["2027-01-15", ""], ["2027-01-22", ""], ["2027-01-29", ""], ["2027-02-05", ""]]);
// durante o filme e na madrugada a noite de sexta continua sendo a atual; no sábado já é a seguinte
assert.equal(diaBR(proximasNoites(d, em("2027-01-08T23:30:00"))[0].inicio), "2027-01-08");
assert.equal(diaBR(proximasNoites(d, em("2027-01-09T01:30:00"))[0].inicio), "2027-01-08");
assert.equal(diaBR(proximasNoites(d, em("2027-01-09T03:00:00"))[0].inicio), "2027-01-12");
// ao vivo só depois das 21h e com a live no ar
assert.equal(noiteNoAr(p[0], true, em("2027-01-08T20:59:00")), false);
assert.equal(noiteNoAr(p[0], true, em("2027-01-08T21:05:00")), true);
assert.equal(noiteNoAr(p[0], false, em("2027-01-08T21:05:00")), false);
// mês temático: quatro sextas seguidas a partir da primeira; some quando é concluído
const mes = mesTematico(d, em("2027-02-13T12:00:00"));
assert.deepEqual(mes.filmes.map(f => [diaBR(f.inicio), f.visto]), [["2027-02-05", true], ["2027-02-12", true], ["2027-02-19", false], ["2027-02-26", false]]);
assert.equal(mes.daSemana.filme.nome, "Filme de teste C");
assert.equal(mesTematico({ ...d, sessoes: d.sessoes.map(s => ({ ...s, status: "Concluído" })) }), null);
// histórico e votação
assert.deepEqual(jaVistos(d, em("2027-01-13T12:00:00")).map(n => n.filme.nome), ["Sociedade da neve", "Pecadores"]);
assert.deepEqual(naVotacao([{ id: "f1" }, { id: "f2" }], d).map(f => f.id), ["f2"]);
// contagem regressiva
assert.equal(contagem(em("2027-01-08T21:00:00"), em("2027-01-02T11:00:00")), "faltam 6 dias e 10 horas");
assert.equal(contagem(em("2027-01-08T21:00:00"), em("2027-01-08T19:59:00")), "falta 1 hora e 1 minuto");
assert.equal(contagem(em("2027-01-08T21:00:00"), em("2027-01-08T20:20:00")), "faltam 40 minutos");
// sem acesso à base CineRic ou com o Notion fora do ar, as sextas continuam aparecendo
assert.equal(proximasNoites({ ...d, sessoes: null }, agora)[0].rotulo, "");
assert.equal(proximasNoites(null, agora).length, 5);

// agenda: na noite de filme saem a live e o CineRic, e a gravação do dia continua ligada ao jogo
const ics = ["BEGIN:VCALENDAR", "BEGIN:VEVENT", "UID:a", "DTSTART:20270108T220000Z", "DTEND:20270109T000000Z", "SUMMARY:LIVE 005/27", "CATEGORIES:Hytale", "END:VEVENT",
  "BEGIN:VEVENT", "UID:a-cineric", "DTSTART:20270109T000000Z", "DTEND:20270109T030000Z", "SUMMARY:CineRic: Pecadores", "X-FILME:Pecadores", "X-CAPA:/capas-filmes/x.jpg", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
const ev = lerCalendario(ics);
assert.deepEqual(livesDoDia(ev, em("2027-01-08T12:00:00")).map(l => [l.titulo, l.filme]), [["LIVE 005/27", ""], ["CineRic: Pecadores", "Pecadores"]]);
assert.equal(jogoDaGravacao({ data: "2027-01-09T04:00:00Z", titulo: "AO VIVO" }, ev), "Hytale");
// o site só lê do Notion os campos desta lista; qualquer outro reprova o teste
const PERMITIDOS = ["Título (BR)", "Título Original", "Gênero", "Duração", "Lançamento", "IMDB", "Trailer", "Capa", "Votação?", "Cinefy", "Nome", "Data", "Filme", "Filmes", "Tipo", "Status", "Pedido por",
  "Estúdio", "País", "Situação da parceria", "Parceria?", "Mostrar no site?", "Link da Steam", "Link do vídeo", "Link do corte", "Texto curto em português", "Texto curto em inglês", "Visualizações totais"];
const php = ["cineric-notion.php", "parcerias.php"].map(f => fs.readFileSync(new URL("../hostinger/api/" + f, import.meta.url), "utf8")).join("\n");
const lidos = [...php.matchAll(/campo\w+\(\$pr, '([^']+)'\)|'property' => '([^']+)'|\$pr\['([^']+)'\]/g)].map(m => m[1] || m[2] || m[3]);
assert.ok(lidos.length > 20);
for (const campo of lidos) assert.ok(PERMITIDOS.includes(campo), "campo fora da lista: " + campo);
console.log("cineric: tudo certo");
