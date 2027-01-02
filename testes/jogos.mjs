// Regras dos jogos que vêm do Notion. Rode com: node testes/jogos.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { mapearPagina } from "../lib/notion.js";
import { acharAppId } from "../lib/steam.js";

// as telas só abrem no navegador: as duas regras são lidas dos próprios arquivos
const regra = (arquivo, nome) => new Function("j", fs.readFileSync(new URL("../public/js/" + arquivo, import.meta.url), "utf8").replace(/\r\n/g, "\n").match(new RegExp("export function " + nome + "\\(j\\) \\{([\\s\\S]*?)\\n\\}"))[1]);
const etapaDe = regra("pecas.js", "etapaDe"), estado = regra("textos-jogos.js", "estado");

const pagina = (nome, categoria, status) => ({
  id: "0-0", url: "", properties: {
    "Nome": { type: "title", title: [{ plain_text: nome }] },
    "Categoria": { type: "select", select: { name: categoria } },
    "Status": { type: "select", select: { name: status } },
    "Na votação?": { type: "checkbox", checkbox: false }
  }
});

// jogo de toda semana que foi zerado vai para Zerados e sai dos frequentes
for (const c of ["Frequente", "De vez em quando", "Série"]) {
  const j = mapearPagina(pagina("Boat Together", c, "Zerado"));
  assert.equal(j.nome, "Boat Together");
  assert.equal(j.status, "Zerado");
  assert.equal(j.frequente, false, "zerado não pode continuar como frequente");
  assert.equal(j.frequencia, "Série");
  assert.equal(etapaDe(j), 3);
  assert.equal(estado(j)[0], "Zerado");
}

// Feito é outra coisa: jogado, sem zerar. Não conta nos Zerados nem volta para a fila
const feito = { ...mapearPagina(pagina("X", "Série", "Feito")), ordemMeta: 1 };
assert.equal(etapaDe(feito), -1);
assert.equal(estado(feito)[0], "Já jogado");
assert.equal(mapearPagina(pagina("X", "Frequente", "Feito")).frequente, true);

// os outros frequentes não mudam
for (const c of ["Frequente", "De vez em quando"]) {
  const j = mapearPagina(pagina("PEAK", c, "Jogando"));
  assert.equal(j.frequente, true);
  assert.equal(j.frequencia, c);
}

// a Steam não acha o jogo por "EAFC 26": o número dele fica guardado no projeto
assert.equal(await acharAppId("EAFC"), "3405690");
assert.equal(await acharAppId("EAFC 26"), "3405690", "EAFC 26 sem capa");
assert.equal(await acharAppId("YAP YAP"), "3834090", "YAP YAP é o YAPYAP");
console.log("jogos: tudo certo");
