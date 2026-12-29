// Publica uma versão do site na Hostinger (lives.temeron.com.br) e cria a Release no GitHub.
//
// Uso:
//   node publicar-site.js --simular        confere tudo e mostra as notas; não publica nada
//   node publicar-site.js                  publica a versão do package.json e pergunta antes
//   node publicar-site.js --sim            publica sem perguntar
//   node publicar-site.js --voltar 1.0.0   põe de novo no ar uma versão já lançada (não cria Release)
//
// Antes de publicar: subir o número em package.json e passar as notas de "Ainda não lançado" para a versão no CHANGELOG.md.
// Toda publicação é Release (não existe Pre-release). Os testes rodam antes; se um falhar, nada é publicado.
//
// Como vai para o ar: junta public/ (sem o admin, que mora em privado/) com hostinger/ (.htaccess e api/) na branch "site"
// do GitHub e pede ao site (api/atualizar.php) que baixe a branch. A chave fica em data/hostinger.json.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { versoesDoHistorico, problemas, VALIDA } from "./versao.js";

const RAIZ = path.dirname(fileURLToPath(import.meta.url)); // funciona com espaços no caminho ("Meu Drive")
const PASTA = path.join(os.tmpdir(), "ric-votacao-site");
const git = (args, cwd = RAIZ) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const tentar = (...a) => { try { return git(...a); } catch { return null; } };
const parar = msg => { console.error("PAROU: " + msg); process.exit(1); };

const opcoes = process.argv.slice(2);
const simular = opcoes.includes("--simular");
const iVoltar = opcoes.indexOf("--voltar");
const voltar = iVoltar >= 0 ? (opcoes[iVoltar + 1] || "").replace(/^v/, "") : null;
const conhecidas = ["--simular", "--sim", "--voltar"];
const estranha = opcoes.find((o, i) => !conhecidas.includes(o) && !(iVoltar >= 0 && i === iVoltar + 1));
if (estranha) parar(`não conheço a opção ${estranha}`);
const repo = git(["remote", "get-url", "origin"]).match(/github\.com[:/](.+?)(?:\.git)?$/)?.[1];

/* ---------- conferir ---------- */
if (tentar(["fetch", "--quiet", "--tags", "origin"]) === null) parar("não consegui falar com o GitHub");
const tags = git(["tag", "--list", "v*"]).split("\n").filter(Boolean);
const versao = voltar ?? JSON.parse(fs.readFileSync(path.join(RAIZ, "package.json"), "utf8")).version;
const tag = "v" + versao;
let origem = "HEAD", notas = "";

if (voltar !== null) {
  if (!VALIDA.test(voltar) || !tags.includes(tag)) parar(`a versão "${voltar}" não existe. Lançadas: ${tags.join(", ") || "nenhuma"}`);
  origem = tag;
} else {
  if (git(["branch", "--show-current"]) !== "main") parar("a publicação sai da branch main");
  if (git(["status", "--porcelain", "--untracked-files=no"])) parar("há mudanças que ainda não foram salvas no git");
  const soltos = git(["status", "--porcelain", "--", "public", "hostinger"]);
  if (soltos) parar("há arquivos novos fora do git:\n" + soltos);
  const historico = versoesDoHistorico(fs.readFileSync(path.join(RAIZ, "CHANGELOG.md"), "utf8"));
  const erros = problemas({ versao, historico, tags });
  if (erros.length) parar(erros.join("; "));
  notas = historico[0].notas;
  for (const t of fs.readdirSync(path.join(RAIZ, "testes")).filter(f => f.endsWith(".mjs")))
    try { console.log(execFileSync(process.execPath, [path.join(RAIZ, "testes", t)], { encoding: "utf8" }).trim()); }
    catch (e) { parar(`o teste ${t} falhou\n${e.stderr || e.message}`); }
  try { execFileSync("gh", ["auth", "status"], { stdio: "ignore" }); } catch { parar("o GitHub CLI não está conectado (gh auth login)"); }
}

console.log(`\nVersão:  ${versao}${voltar !== null ? "  (retorno)" : ""}\nGitHub:  ${repo}  ·  ${tag}`);
if (notas) console.log("\n" + notas + "\n");
if (simular) { console.log("Conferido. Nada foi publicado (--simular)."); process.exit(0); }
if (!opcoes.includes("--sim")) {
  const p = readline.createInterface({ input: process.stdin, output: process.stdout });
  const r = await p.question(`Publicar a versão ${versao} agora? (s/n) `);
  p.close();
  if (!/^s(im)?$/i.test(r.trim())) { console.log("Nada foi publicado."); process.exit(0); }
}

/* ---------- montar a branch "site" ---------- */
tentar(["worktree", "remove", "--force", PASTA]);
fs.rmSync(PASTA, { recursive: true, force: true });
tentar(["worktree", "prune"]);
const temRemota = tentar(["fetch", "origin", "site"]) !== null;
if (temRemota) {
  git(["worktree", "add", "-B", "site", PASTA, "origin/site"]);
} else {
  git(["worktree", "add", "--detach", PASTA]);
  git(["checkout", "--orphan", "site"], PASTA);
  git(["rm", "-rf", "--quiet", "."], PASTA);
}
// troca todo o conteúdo pelo da versão
for (const f of fs.readdirSync(PASTA)) if (f !== ".git") fs.rmSync(path.join(PASTA, f), { recursive: true, force: true });
// só vai para o site o que está salvo no git: mudança em teste no PC não sai sem querer
const SALVO = path.join(os.tmpdir(), "ric-votacao-salvo");
fs.rmSync(SALVO, { recursive: true, force: true });
fs.mkdirSync(SALVO);
execFileSync("git", ["archive", "--format=tar", "-o", path.join(SALVO, "site.tar"), origem, "public", "hostinger"], { cwd: RAIZ });
execFileSync("tar", ["-xf", "site.tar"], { cwd: SALVO });
fs.cpSync(path.join(SALVO, "public"), PASTA, { recursive: true, filter: f => !f.endsWith("config-publico.js") });
fs.cpSync(path.join(SALVO, "hostinger"), PASTA, { recursive: true });
fs.rmSync(SALVO, { recursive: true, force: true });
fs.writeFileSync(path.join(PASTA, ".gitignore"), "api/dados/\n");
fs.writeFileSync(path.join(PASTA, "versao.json"), JSON.stringify({ versao }) + "\n"); // para conferir o que está no ar

git(["add", "-A"], PASTA);
if (!git(["status", "--porcelain"], PASTA)) {
  console.log("O conteúdo já é igual ao da última publicação.");
} else {
  git(["commit", "--quiet", "-m", `Site ${versao}${voltar !== null ? " (retorno)" : ""}`], PASTA);
  git(["push", "--quiet", "origin", "site"], PASTA);
  console.log("Branch site atualizada no GitHub.");
}
const sha = git(["rev-parse", "HEAD"], PASTA);
git(["worktree", "remove", "--force", PASTA]);

/* ---------- pôr no ar ---------- */
const cfg = JSON.parse(fs.readFileSync(path.join(RAIZ, "data", "hostinger.json"), "utf8"));
const url = cfg.url.replace(/placar\.php$/, "atualizar.php");
const r = await fetch(url, { method: "POST", headers: { "X-Chave": cfg.chave, "Content-Type": "application/json" }, body: JSON.stringify({ sha }) });
const d = await r.json().catch(() => ({}));
if (!r.ok) parar(`o site respondeu ${r.status}: ${d.erro || "erro"}. Nenhuma Release foi criada.`);
console.log(`Site no ar: ${versao} (${d.versao}), ${d.arquivos} arquivos (${d.apagados} apagados).`);
if (voltar !== null) process.exit(0);

/* ---------- Release: só depois que o site está no ar ---------- */
// O repositório é público: a Release e a main do GitHub levam o projeto sem os documentos internos.
// A main do PC não é enviada, porque o histórico dela tem esses documentos.
const INTERNOS = ["design/PROJETO-SEO-E-ESTRUTURA.md", "design/LEIA-PARA-TEXTOS-E-SEO.md", "design/proposta-2026-12"];
const INDICE = path.join(os.tmpdir(), `ric-indice-${process.pid}`);
const gitIndice = args => execFileSync("git", args, { cwd: RAIZ, encoding: "utf8", env: { ...process.env, GIT_INDEX_FILE: INDICE } }).trim();
gitIndice(["read-tree", "HEAD"]);
gitIndice(["rm", "-r", "--cached", "--quiet", "--ignore-unmatch", "--", ...INTERNOS]);
const arvore = gitIndice(["write-tree"]);
fs.rmSync(INDICE, { force: true });
const publico = git(["commit-tree", arvore, "-p", git(["rev-parse", "origin/main"]), "-m", `Ric Gameplays ${versao}`]);
git(["tag", "-a", tag, publico, "-m", `Ric Gameplays ${versao}`]);
git(["push", "--quiet", "origin", tag]);
git(["push", "--quiet", "origin", `${publico}:refs/heads/main`]); // código e documentação da versão, na capa do repositório
const arqNotas = path.join(os.tmpdir(), `ric-notas-${versao}.md`);
fs.writeFileSync(arqNotas, notas + "\n");
try {
  console.log("Release: " + execFileSync("gh", ["release", "create", tag, "--repo", repo, "--verify-tag", "--latest", "--title", `Ric Gameplays ${versao}`, "--notes-file", arqNotas], { encoding: "utf8" }).trim());
} finally { fs.rmSync(arqNotas, { force: true }); }
