// O site mostra só a porcentagem das metas do incentive.gg, nunca o valor. Rode com: node testes/metas.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
const ler = f => fs.readFileSync(new URL("../public/" + f, import.meta.url), "utf8");
for (const f of ["js/metas.js", "js/pagina-cinema.js"]) assert.ok(!/currency|R\$|BRL/.test(ler(f)), f + " mostra valor em reais");
// palavras que a página do CineRic não usa
assert.ok(!/filme grátis|filme completo|ingresso: grátis/i.test(ler("cinema.html") + ler("js/pagina-cinema.js") + ler("js/ingresso.js")));
console.log("metas ok");
