// Teste das parcerias e do mapa: node testes/parcerias.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import { codigoDoPais, nomeDoPais, juntar } from "../public/js/parcerias-dados.js";
const ler = f => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), extras = JSON.parse(ler("public/dados/parcerias.json")), mapa = ler("public/img/mapa.svg");
// país novo no Notion entra no mapa sozinho: nome em português -> código, com desenho e bandeira
for (const [nome, c] of [["Turquia", "tr"], ["Vietnã", "vn"], ["Japão", "jp"], ["Estados Unidos", "us"], ["EUA", "us"], ["Coreia do Sul", "kr"], ["Polônia", "pl"], ["Inglaterra", "gb"], ["Portugal", "pt"], ["Singapura", "sg"]]) {
  assert.equal(codigoDoPais(nome), c, nome);
  assert.ok(mapa.includes(`id="${c}"`), "mapa sem " + nome);
  assert.ok(fs.existsSync(new URL(`../public/img/bandeiras/${c}.svg`, import.meta.url)), "sem bandeira: " + nome);
}
assert.equal(codigoDoPais("Terra do Nunca"), null);
const lista = ler("public/js/parcerias-dados.js").match(/CODIGOS = "([a-z]+)"/)[1].match(/../g);
assert.deepEqual(lista, fs.readdirSync(new URL("../public/img/bandeiras", import.meta.url)).map(f => f.slice(0, 2)).sort());
assert.equal(nomeDoPais("vn", "en"), "Vietnam");
// o Notion vale mais que o arquivo; campo que ainda não existe usa o arquivo
const base = { id: "1", estudio: "Ranke Studios", pais: "Turquia", situacao: "A jogar", capa: null, steam: null, video: null, corte: null, textoPt: null, textoEn: null, visualizacoes: null };
const [a] = juntar([{ ...base, nome: "Lost In Your Eyes" }], extras), [b] = juntar([{ ...base, nome: "Lost In Your Eyes", steam: "https://store.steampowered.com/app/1", textoEn: "New text" }], extras, "en");
assert.ok(a.steam.includes("4038300") && a.texto.startsWith("Dois jogadores presos") && a.publicados === 0);
assert.ok(b.steam.endsWith("/1") && b.texto === "New text" && b.pais === "Turkey");
assert.equal(juntar([{ ...base, nome: "Christmasing Around", pais: "Vietnã" }], extras)[0].publicados, 15);
assert.equal(juntar([{ ...base, nome: "Jogo Novo", pais: "Japão" }], extras)[0].codigo, "jp"); // jogo sem detalhes no arquivo também aparece
// mapa leve: até 40 KB comprimido e até 10 KB de JavaScript
assert.ok(zlib.gzipSync(mapa).length < 40960);
assert.ok(Buffer.byteLength(ler("public/js/mapa.js")) < 10240);
console.log("parcerias: tudo certo");
