// Cada jogo da lista de cenas tem os dois tamanhos, e não sobra imagem sem uso. Rode com: node testes/imagens.mjs
import assert from "node:assert/strict";
import fs from "node:fs";

// a tela só abre no navegador: a lista é lida do próprio arquivo
const pasta = new URL("../public/img/jogos/", import.meta.url);
const cenas = new Function("return " + fs.readFileSync(new URL("../public/js/pecas.js", import.meta.url), "utf8").match(/const CENAS = (\{[\s\S]*?\});/)[1])();
const esperados = Object.keys(cenas).flatMap(n => [n + ".webp", n + "-p.webp"]).sort();
assert.deepEqual(fs.readdirSync(pasta).sort(), esperados);
for (const f of esperados) assert.ok(fs.statSync(new URL(f, pasta)).size < (f.endsWith("-p.webp") ? 80 : 300) * 1024, f + " está pesada");
const numeros = Object.values(cenas).filter(Boolean);
assert.equal(new Set(numeros).size, numeros.length, "dois jogos com o mesmo número da Steam");

console.log("imagens: tudo certo");
