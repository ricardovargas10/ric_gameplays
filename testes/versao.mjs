// Teste das regras de versão: node testes/versao.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { versoesDoHistorico, problemas, compara } from "../versao.js";
const md = "# H\n\n## [Ainda não lançado]\n\n### Novo\n- x\n\n## [1.10.0] - 2027-01-02\n\n### Novo\n- a\n\n## [1.9.0] - 2027-01-01\n- b\n";
const h = versoesDoHistorico(md);
assert.deepEqual(h.map(v => v.versao), ["1.10.0", "1.9.0"]);
assert.equal(h[0].notas, "### Novo\n- a");
assert.ok(compara("1.10.0", "1.9.0") > 0);
assert.deepEqual(problemas({ versao: "1.10.0", historico: h, tags: ["v1.9.0"] }), []);
assert.match(problemas({ versao: "1.10.0", historico: h, tags: ["v1.10.0"] })[0], /já foi lançada/);
assert.match(problemas({ versao: "1.11.0", historico: h, tags: [] })[0], /falta a versão/);
assert.match(problemas({ versao: "1.9.0", historico: h, tags: ["v1.10.0"] }).join(), /menor que a última/);
assert.match(problemas({ versao: "1.2.0-beta", historico: h, tags: [] })[0], /não é um número/); // sem Pre-release
assert.ok(versoesDoHistorico(fs.readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8")).length);
console.log("versao: tudo certo");
