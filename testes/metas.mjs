// Quais metas do incentive.gg aparecem na página Cinema. Rode com: node testes/metas.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { mesmoJogo } from "../public/js/agenda-dados.js";

// a tela só abre no navegador: a regra é lida do próprio arquivo
const codigo = fs.readFileSync(new URL("../public/js/metas.js", import.meta.url), "utf8").match(/export const ehFilme = (.+);/)[1];
const ehFilme = new Function("mesmoJogo", "return " + codigo)(mesmoJogo);
const filmes = [{ nome: "Pecadores" }, { nome: "Eduardo & Mônica" }];

assert.equal(ehFilme({ nome: "Filme: Gente Grande" }, []), true);
assert.equal(ehFilme({ nome: "Série: Dark" }, []), true);
assert.equal(ehFilme({ nome: "PECADORES" }, filmes), true, "filme que já está no site entra sem o começo Filme:");
assert.equal(ehFilme({ nome: "Upgrade do PC" }, filmes), false);
assert.equal(ehFilme({ nome: "Filmadora nova" }, filmes), false);

console.log("metas ok");
