// Votação do próximo jogo · Ric Gameplays
// Rode com:  npm start   (ou dois cliques em iniciar.bat)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import { criarIgdb } from "./lib/igdb.js";
import { ler, gravar, gravarAgora, gravarPendentes } from "./lib/store.js";
import { buscarJogos, buscarFilmes, buscarFilmesMarcados } from "./lib/notion.js";
import { infoFilme, idImdb } from "./lib/filmes.js";
import { acharAppId, detalhes, limparCache, normalizar } from "./lib/steam.js";
import { criarTwitch, PREFIXO, PREFIXO_ENTRE, tituloRecompensa } from "./lib/twitch.js";
import { criarPublicador } from "./lib/publico.js";
import { EXTRAS } from "./lib/extras.js";
import { anotar, juntarGravacoes, resumo as resumoLives } from "./lib/lives.js";

const PORTA = Number(process.env.PORTA || 3000);
const BASE = `http://localhost:${PORTA}`;
const HOSTS_ACEITOS = new Set([`localhost:${PORTA}`, `127.0.0.1:${PORTA}`]);
const PUBLICO = path.join(import.meta.dirname, "public");
// o admin fica fora de public/: só este servidor (no PC do Ric) entrega a página
const ADMIN_HTML = path.join(import.meta.dirname, "privado", "admin.html");
const DATABASE_PADRAO = "40218ed4dd2a801d9f3df813afb0342f"; // Ideias de jogos
const FILMES_PADRAO = "7ab23381-a8e9-4195-85fa-4da96e1c23ff"; // base de filmes do Ric (biblioteca_filmes_database)

/* ---------- dados ---------- */
let conta = ler("conta.json", { notion: { databaseId: DATABASE_PADRAO }, steamManual: {} });
conta.notion = conta.notion || { databaseId: DATABASE_PADRAO };
conta.steamManual = conta.steamManual || {};
// site na Hostinger: a chave fica em data/hostinger.json e nunca sai do PC; o site só guarda o resumo (hash) dela
const hostinger = ler("hostinger.json", {});
hostinger.url = hostinger.url || "https://ricgameplays.com.br/api/placar.php";
if (!hostinger.chave) { hostinger.chave = crypto.randomBytes(32).toString("hex"); gravarAgora("hostinger.json", hostinger); }
const salvarConta = () => gravarAgora("conta.json", conta);
const publicadorHostinger = criarPublicador(() => hostinger);

let votacao = ler("votos.json", { votos: {}, ultimos: [], vistos: [] });
votacao.vistos = votacao.vistos || [];
votacao.votosEntre = votacao.votosEntre || {};
votacao.ultimosEntre = votacao.ultimosEntre || [];
votacao.votosCinema = votacao.votosCinema || {};
votacao.ultimosCinema = votacao.ultimosCinema || [];
// filmes que venceram na regra antiga (até a versão 3.2.0, o primeiro a bater a meta vencia); hoje a votação só mostra a preferência
votacao.cinema = votacao.cinema || { fila: [], assistidos: [], rodada: 1 };
const jaVenceu = id => votacao.cinema.fila.some(x => x.id === id) || votacao.cinema.assistidos.some(x => x.id === id);

// Votações: principal (os jogos do canal), entre (jogos curtos, sem votação hoje) e cinema (filmes)
// prefixosAntigos: nomes que as recompensas já tiveram, para ainda reconhecer resgates feitos com eles
const LISTAS = {
  // cada lista tem uma meta só em votos, igual para todos os jogos dela (ajustável no admin)
  principal: { campo: "opcao", votos: "votos", ultimos: "ultimos", zerado: "zeradoEm", prefixo: PREFIXO, prefixosAntigos: ["Série: ", "Voto: "], chave: id => id, itens: () => jogos, custo: () => conta.twitch.custo || 250, metaFixaVotos: () => conta.twitch.metaSeries || 40, prompt: "Seu voto soma pontos para o próximo jogo." },
  entre: { campo: "entreLives", votos: "votosEntre", ultimos: "ultimosEntre", zerado: "zeradoEmEntre", prefixo: PREFIXO_ENTRE, prefixosAntigos: ["Entre lives: "], chave: id => "entre:" + id, itens: () => jogos, custo: () => conta.twitch.custoEntre || 100, semVotacao: true, metaFixaVotos: () => conta.twitch.metaCurtos || 20, prompt: "Seu voto soma pontos para o próximo jogo entre lives." },
  // CineRic: filmes com "Votação?" marcado no Notion, recompensa "Filme: nome do filme". Sem meta: os mais votados têm prioridade e a lista final é do Ric.
  // Filme que já entrou na Agenda de Lives sai da votação sozinho.
  cinema: { campo: "opcao", votos: "votosCinema", ultimos: "ultimosCinema", zerado: "zeradoEmCinema", prefixo: "Filme: ", prefixosAntigos: [], chave: id => "filme:" + id, semMeta: true, itens: () => filmes.filter(f => !jaVenceu(f.id) && !filmesMarcados.has(f.id)), custo: () => conta.twitch.custoCinema || 250, metaFixaVotos: () => conta.twitch.metaCinema || 40, prompt: "Seu voto ajuda a escolher o próximo filme da live." }
};
const nomeLista = l => (LISTAS[l] ? l : "principal");

// Meta de cada jogo: a mesma quantidade de votos para todos os jogos da lista
function metaDoJogo(j, lista) {
  const L = LISTAS[lista];
  const v = L.metaFixaVotos();
  return { metaPontos: v * L.custo(), metaVotos: v };
}
// A meta é o máximo: o placar nunca mostra nem conta mais votos que ela.
// Se a meta for aumentada no admin, o que estava guardado acima dela volta a aparecer.
function votosDe(j, lista) {
  const L = LISTAS[lista];
  return L.semMeta ? votacao[L.votos][j.id] || 0 : Math.min(votacao[L.votos][j.id] || 0, L.metaFixaVotos());
}

// Fila de quem bateu a meta, por votação: a ordem de chegada não muda mais, mesmo que outro jogo
// passe em votos depois. Sai da fila só quem voltar a ficar abaixo da meta (zerar, ajuste manual, meta maior).
votacao.batidas = votacao.batidas || {};
const filaDe = lista => (votacao.batidas[lista] = votacao.batidas[lista] || []);
function posicaoNaFila(id, lista) {
  const i = LISTAS[lista]?.semMeta ? votacao.cinema.fila.findIndex(x => x.id === id) : filaDe(lista).indexOf(id);
  return i < 0 ? null : i;
}
// devolve true se a fila mudou (aí as recompensas precisam ser revistas)
function atualizarFilas() {
  let mudou = false;
  for (const [lista, L] of Object.entries(LISTAS)) {
    if (L.semMeta) continue; // filme não tem meta nem fila
    const meta = L.metaFixaVotos(), votos = votacao[L.votos];
    const fila = filaDe(lista).filter(id => (votos[id] || 0) >= meta);
    const novos = Object.keys(votos).filter(id => votos[id] >= meta && !fila.includes(id)).sort((a, b) => votos[b] - votos[a]);
    if (novos.length || fila.length !== filaDe(lista).length) mudou = true;
    votacao.batidas[lista] = [...fila, ...novos];
  }
  return mudou;
}

// cada voto vai para o disco na hora: fechar a janela no X não perde nada
const salvarVotos = () => gravarAgora("votos.json", votacao);

let jogos = ler("jogos.json", null) || ler("../exemplo/jogos-exemplo.json", []);
let filmes = ler("filmes.json", []);
let filmesMarcados = new Set(ler("filmes-marcados.json", [])); // filmes que já têm data na Agenda de Lives
const filmeInfo = ler("filmes-info.json", {}); // id da página -> capa, sinopse... (TMDB ou Wikipédia)
const fonteFilmes = { ultimaSync: null, erro: null };
const fonte = { origem: conta.notion.token ? "notion" : "exemplo", ultimaSync: null, erro: null };
let steamInfo = {}; // id da página -> dados da Steam
const igdbInfo = ler("igdb.json", {}); // id da página -> { nome, generos, quando } (gêneros pela base da Twitch)

/* ---------- estado enviado para as telas ---------- */
function jogoPublico(j, lista = "principal") {
  // dados da Steam; para jogos fora da Steam (Valorant, Hytale...), os guardados em lib/extras.js
  const s = { ...EXTRAS[normalizar(j.nome)], ...steamInfo[j.id] };
  if (!s.generos?.length) s.generos = EXTRAS[normalizar(j.nome)]?.generos;
  return {
    id: j.id, nome: j.nome, opcao: j.opcao, entreLives: !!j.entreLives, frequente: !!j.frequente,
    status: j.status, tipo: j.tipo, plataforma: j.plataforma,
    frequencia: j.frequencia, preco: j.preco, promo: j.promo,
    votos: votosDe(j, lista), // nunca passa da meta
    ...metaDoJogo(j, lista),
    ordemMeta: posicaoNaFila(j.id, lista),
    precoSteam: steamInfo[j.id]?.precoCheio ?? null,
    capa: capaNoSite(j) || s.capa || null,
    capaNotion: capaNoSite(j), // vale mais que a cena escolhida no site
    capaVertical: s.capaVertical || null,
    fundo: s.fundo || null,
    sinopse: j.sinopseNotion || s.sinopse || null,
    generos: igdbInfo[j.id]?.generos?.length ? igdbInfo[j.id].generos : (s.generos || []),
    lancamento: s.lancamento || null,
    desenvolvedora: s.desenvolvedora || null,
    lojaUrl: j.afiliado || s.lojaUrl || null,
    lojaNome: j.afiliado ? "Comprar o jogo" : (s.lojaNome || "Ver na Steam"),
    afiliado: !!j.afiliado
  };
}
/* capa do filme ou do jogo: a imagem enviada para o Notion tem link que expira em 1 hora.
   O PC baixa uma cópia (data/capas-filmes), entrega em /capas-filmes/... e manda a mesma cópia pra Hostinger. */
const PASTA_CAPAS = path.join(import.meta.dirname, "data", "capas-filmes");
fs.mkdirSync(PASTA_CAPAS, { recursive: true });
const capasFilmes = ler("capas-filmes.json", {}); // id do filme -> { nome, origem, naHostinger }
const linkExpira = u => /X-Amz-|amazonaws\.com|secure\.notion-static\.com|file\.notion\.so/.test(u || "");
function nomeDaCapa(f) {
  const semConsulta = String(f.capaNotion).split("?")[0];
  const ext = (semConsulta.match(/\.(jpe?g|png|webp|gif)$/i)?.[1] || "jpg").toLowerCase().replace("jpeg", "jpg");
  return `${f.id}-${crypto.createHash("sha1").update(semConsulta).digest("hex").slice(0, 10)}.${ext}`;
}
let guardandoCapas = false;
async function guardarCapasFilmes() {
  if (guardandoCapas) return;
  guardandoCapas = true;
  let mudou = false;
  for (const f of [...filmes, ...jogos]) {
    if (!linkExpira(f.capaNotion)) continue;
    const nome = nomeDaCapa(f);
    const atual = capasFilmes[f.id];
    const arquivo = path.join(PASTA_CAPAS, nome);
    try {
      if (!atual || atual.nome !== nome || !fs.existsSync(arquivo)) {
        const r = await fetch(f.capaNotion);
        if (!r.ok) throw new Error("Notion respondeu " + r.status);
        fs.writeFileSync(arquivo, Buffer.from(await r.arrayBuffer()));
        if (atual?.nome && atual.nome !== nome) fs.rmSync(path.join(PASTA_CAPAS, atual.nome), { force: true }); // troca de imagem: a antiga sai
        capasFilmes[f.id] = { nome, naHostinger: false };
        mudou = true;
      }
      if (!capasFilmes[f.id].naHostinger && hostinger.chave) {
        const r = await fetch(hostinger.url.replace(/placar\.php$/, "capa.php") + "?nome=" + encodeURIComponent(nome), {
          method: "POST", headers: { "X-Chave": hostinger.chave, "Content-Type": "application/octet-stream" }, body: fs.readFileSync(arquivo)
        });
        if (r.ok) { capasFilmes[f.id].naHostinger = true; mudou = true; }
      }
    } catch (e) { console.error("Capa de " + f.nome + ":", e.message); }
  }
  if (mudou) { gravarAgora("capas-filmes.json", capasFilmes); avisarEstado(); }
  guardandoCapas = false;
}
function capaNoSite(f) {
  const c = capasFilmes[f.id];
  if (c && linkExpira(f.capaNotion) && c.nome === nomeDaCapa(f)) return "/capas-filmes/" + c.nome;
  return f.capaNotion && !linkExpira(f.capaNotion) ? f.capaNotion : null;
}
function capaDoFilme(f, i) {
  const c = capaNoSite(f);
  if (c) return c;
  return i.capa || f.capaNotion || null; // pôster não entra: é vertical e tem texto
}
function filmePublico(f) {
  const i = filmeInfo[f.id] || {};
  return {
    id: f.id, nome: f.nome, opcao: f.opcao, assistidoEm: f.assistidoEm,
    ano: f.ano || i.ano || null, duracao: i.duracao || null, generos: f.generos?.length ? f.generos : (i.generos || []), nota: i.nota || null,
    capa: capaDoFilme(f, i), poster: i.poster || null,
    sinopse: f.sinopseNotion || i.sinopse || null,
    imdbUrl: f.imdbUrl || (i.imdb ? `https://www.imdb.com/title/${i.imdb}/` : null),
    original: f.original || null, duracaoTexto: f.duracaoTexto || null, direcao: f.direcao || [], elenco: f.elenco || [], notaImdb: f.notaImdb || null, trailer: f.trailer || null,
    votos: votosDe(f, "cinema"), ...metaDoJogo(f, "cinema"), ordemMeta: posicaoNaFila(f.id, "cinema")
  };
}
function estadoCinema() {
  const porId = id => filmes.find(f => f.id === id);
  const vencedor = x => { const f = porId(x.id); return { ...(f ? filmePublico(f) : { id: x.id, nome: x.nome }), ganhouEm: x.ganhouEm, rodada: x.rodada, assistidoEm: x.assistidoEm || null }; };
  const opcoes = LISTAS.cinema.itens().filter(f => f.opcao).map(filmePublico);
  return {
    opcoes, total: opcoes.reduce((a, f) => a + f.votos, 0), ultimos: votacao.ultimosCinema, custo: LISTAS.cinema.custo(),
    rodada: votacao.cinema.rodada || 1,
    fila: votacao.cinema.fila.map(vencedor),                         // próximas sessões, na ordem em que venceram
    assistidos: [...votacao.cinema.assistidos].reverse().map(vencedor) // sessões que já rolaram, da mais recente
  };
}
function estadoPublico() {
  const todos = jogos.map(j => jogoPublico(j));
  const opcoes = todos.filter(j => j.opcao);
  const entre = jogos.filter(j => j.entreLives).map(j => jogoPublico(j, "entre"));
  return {
    opcoes,
    biblioteca: todos,
    total: opcoes.reduce((a, j) => a + j.votos, 0),
    ultimos: votacao.ultimos,
    custo: conta.twitch?.custo || null,
    // votação entre lives: as telas abertas com ?lista=entre usam este bloco
    entre: { opcoes: entre, total: entre.reduce((a, j) => a + j.votos, 0), ultimos: votacao.ultimosEntre, custo: LISTAS.entre.custo() },
    // Frequentes (Frequência "Fixo"): só para mostrar, sem votação
    frequentes: todos.filter(j => j.frequente),
    // série em andamento: Status "Jogando" no Notion, tirando frequentes e jogos curtos
    jogandoAgora: todos.filter(j => j.status === "Jogando" && !j.frequente && !j.entreLives),
    aoVivo: twitch.status().conectado,
    // cinema: as telas abertas com ?lista=cinema usam este bloco
    cinema: estadoCinema()
  };
}

/* ---------- atualizações ao vivo (SSE) ---------- */
const clientes = new Set();
function enviar(evento, dados) {
  const msg = `event: ${evento}\ndata: ${JSON.stringify(dados)}\n\n`;
  clientes.forEach(res => res.write(msg));
}
let estadoTimer;
function avisarEstado() {
  clearTimeout(estadoTimer);
  estadoTimer = setTimeout(() => { const s = estadoPublico(); enviar("estado", s); publicarEstado(s); }, 80);
}

// Site público: o placar (pequeno, muda a cada voto) e a biblioteca (grande, muda pouco) vão em linhas separadas
let assinaturaBiblioteca = "";
function publicarEstado(s) {
  const { biblioteca, ...placar } = s;
  publicadorHostinger.publicar("placar", placar);
  const assinatura = JSON.stringify(biblioteca);
  if (assinatura !== assinaturaBiblioteca) { assinaturaBiblioteca = assinatura; publicadorHostinger.publicar("biblioteca", biblioteca); }
}
setInterval(() => clientes.forEach(res => res.write(": ping\n\n")), 25000);

/* ---------- votos ---------- */
function registrarVoto(jogoId, quem, lista = "principal") {
  const L = LISTAS[lista];
  const j = L.itens().find(x => x.id === jogoId && x[L.campo]);
  if (!j) return false;
  const votos = votacao[L.votos];
  if (!L.semMeta && votosDe(j, lista) >= L.metaFixaVotos()) return false; // já bateu a meta: não soma mais
  votos[j.id] = (votos[j.id] || 0) + 1;
  // quantos votos essa pessoa já deu nesse jogo (aparece em "Últimos votos")
  const pessoas = (votacao.porPessoa = votacao.porPessoa || {});
  const doJogo = ((pessoas[lista] = pessoas[lista] || {})[j.id] = pessoas[lista][j.id] || {});
  doJogo[quem] = (doJogo[quem] || 0) + 1;
  votacao[L.ultimos] = [{ quem, jogoId: j.id, jogo: j.nome, n: doJogo[quem], t: Date.now() }, ...votacao[L.ultimos]].slice(0, 30);
  const bateuMeta = atualizarFilas();
  salvarVotos();
  if (bateuMeta) atualizarRecompensasSozinho(); // desliga a recompensa de quem bateu a meta
  const total = L.itens().filter(x => x[L.campo]).reduce((a, x) => a + votosDe(x, lista), 0);
  enviar("voto", { lista, jogoId: j.id, jogo: j.nome, quem, n: doJogo[quem], votos: votos[j.id], total, t: Date.now() });
  avisarEstado();
  return true;
}

/* ---------- Twitch ---------- */
conta.twitch = conta.twitch || {};
const twitch = criarTwitch({
  getConta: () => conta.twitch,
  salvarConta: c => { conta.twitch = c; salvarConta(); },
  aoMudarStatus: () => avisarEstado(),
  aoResgatar: r => processarResgate(r),
  aoConectar: () => { recuperarResgates(); atualizarRecompensasSozinho(); }
});

function processarResgate({ id, quem, rewardId, titulo, t }) {
  // o mesmo resgate pode chegar duas vezes (reconexão ou recuperação): conta uma só
  if (votacao.vistos.includes(id)) return;
  // de qual votação é: pela recompensa criada aqui ou, se foi feita à mão, pelo começo do título
  let chave = conta.twitch.recompensas?.[rewardId];
  let lista = "principal", jogoId = null;
  if (chave) {
    if (chave.startsWith("entre:")) { lista = "entre"; jogoId = chave.slice(6); }
    else if (chave.startsWith("filme:")) { lista = "cinema"; jogoId = chave.slice(6); }
    else jogoId = chave;
  } else {
    let prefixo;
    const [nome, L] = Object.entries(LISTAS).find(([, L]) => (prefixo = [L.prefixo, ...L.prefixosAntigos].find(p => titulo.startsWith(p)))) || [];
    if (L) {
      lista = nome;
      const alvo = normalizar(titulo.slice(prefixo.length));
      jogoId = L.itens().find(j => tituloBate(j.nome, alvo))?.id;
    }
  }
  const zerado = votacao[LISTAS[lista].zerado];
  if (zerado && t && t < zerado) return; // resgate de antes de zerar
  votacao.vistos = [...votacao.vistos, id].slice(-5000);
  if (jogoId) registrarVoto(jogoId, quem, lista); else salvarVotos();
}
// o título da recompensa pode ter sido cortado em 45 caracteres
function tituloBate(nome, alvo) {
  const n = normalizar(nome);
  return n === alvo || (alvo.length >= 20 && n.startsWith(alvo));
}

// votos feitos enquanto o programa estava fechado ou sem internet
async function recuperarResgates() {
  try {
    const lista = await twitch.resgatesRecentes();
    const antes = votacao.vistos.length;
    lista.forEach(processarResgate);
    const novos = votacao.vistos.length - antes;
    if (novos) console.log(`  ${novos} voto(s) feitos com o programa fechado foram recuperados.`);
  } catch (e) {
    console.error("Não deu para recuperar votos antigos:", e.message);
  }
}

/* ---------- Notion + Steam ---------- */
const chaveOpcoes = lista => lista.filter(j => j.opcao || j.entreLives).map(j => `${j.id}:${j.nome}:${!!j.opcao}:${!!j.entreLives}`).sort().join("|");

// as recompensas que precisam existir na Twitch agora, das duas votações
function itensRecompensa() {
  // quem bateu a meta não tem mais recompensa: a vaga já está garantida;
  // jogos curtos não têm votação (o Ric joga quando quiser), então nunca têm recompensa
  return Object.entries(LISTAS).filter(([, L]) => !L.semVotacao).flatMap(([lista, L]) => L.itens().filter(j => j[L.campo] && posicaoNaFila(j.id, lista) === null).map(j => ({
    chave: L.chave(j.id), titulo: tituloRecompensa(j.nome, L.prefixo), custo: L.custo(), prompt: L.prompt
  })));
}

async function sincronizarNotion() {
  if (!conta.notion.token) { fonte.origem = "exemplo"; return; }
  try {
    const antes = chaveOpcoes(jogos);
    jogos = await buscarJogos({ token: conta.notion.token, databaseId: conta.notion.databaseId || DATABASE_PADRAO });
    gravar("jogos.json", jogos);
    Object.assign(fonte, { origem: "notion", ultimaSync: Date.now(), erro: null });
    avisarEstado();
    completarIgdb(); // jogo novo no Notion ganha os gêneros da Twitch
    completarSteam();
    if (chaveOpcoes(jogos) !== antes) atualizarRecompensasSozinho();
  } catch (e) {
    Object.assign(fonte, { erro: e.message });
  }
  await sincronizarFilmes();
}

// filmes do cinema (base "Filmes" no Notion); a página precisa estar ligada à integração, como a de jogos
async function sincronizarFilmes() {
  try {
    const naVotacao = () => LISTAS.cinema.itens().filter(f => f.opcao).map(f => f.id + f.nome).sort().join("|"), antes = naVotacao();
    const marcados = await buscarFilmesMarcados({ token: conta.notion.token });
    // a base tem séries e animes também; o cinema usa só os filmes
    filmes = (await buscarFilmes({ token: conta.notion.token, databaseId: conta.notion.filmesId || FILMES_PADRAO })).filter(f => (!f.categoria || f.categoria === "Filme") && (f.opcao || jaVenceu(f.id)));
    filmesMarcados = new Set(marcados);
    gravar("filmes.json", filmes);
    gravar("filmes-marcados.json", marcados);
    Object.assign(fonteFilmes, { ultimaSync: Date.now(), erro: null });
    avisarEstado();
    completarFilmes();
    guardarCapasFilmes();
    if (naVotacao() !== antes) atualizarRecompensasSozinho(); // filme que entrou na Agenda perde a recompensa na Twitch
  } catch (e) {
    Object.assign(fonteFilmes, { erro: e.message });
  }
}
// capa e sinopse de cada filme: busca quem é novo, mudou de nome/ano/IMDb ou foi buscado há mais de 30 dias
let completandoFilmes = false;
async function completarFilmes(forcar = false) {
  if (completandoFilmes) return;
  completandoFilmes = true;
  let mudou = false;
  const chaveTmdb = conta.tmdb?.chave || null;
  for (const f of filmes) {
    if (!f.opcao && !jaVenceu(f.id)) continue; // só os filmes da votação
    if (f.capaNotion && f.sinopseNotion) continue; // já tem tudo no Notion
    const imdb = idImdb(f.imdbUrl);
    const marca = [f.nome, f.ano, imdb, !!chaveTmdb].join("|");
    const atual = filmeInfo[f.id];
    if (!forcar && atual && atual.marca === marca && Date.now() - atual.quando < 30 * 86400000) continue;
    try {
      const d = await infoFilme({ nome: f.nome, ano: f.ano, imdb }, chaveTmdb);
      filmeInfo[f.id] = { ...(d || {}), marca, quando: Date.now() };
      mudou = true;
    } catch (e) { console.error("Filme " + f.nome + ":", e.message); }
  }
  if (mudou) { gravarAgora("filmes-info.json", filmeInfo); avisarEstado(); }
  completandoFilmes = false;
}

// Marcou ou desmarcou "É opção?" no Notion: liga ou desliga a recompensa na Twitch sozinho.
// Os votos do jogo desmarcado ficam guardados e voltam se ele entrar de novo na votação.
let atualizandoRecompensas = null;
function atualizarRecompensasSozinho() {
  if (!conta.twitch.custo || !twitch.status().conectado) return;
  atualizandoRecompensas = (atualizandoRecompensas || Promise.resolve())
    .then(() => twitch.sincronizarRecompensas(itensRecompensa()))
    .then(rel => rel.forEach(x => console.log(`  Recompensa ${x.ok ? "" : "(erro) "}${x.jogo}: ${x.acao}`)))
    .catch(e => console.error("Não deu para atualizar as recompensas:", e.message))
    .finally(() => avisarEstado());
}

let completando = false;
async function completarSteam() {
  if (completando) return;
  completando = true;
  // jogos da votação primeiro
  const fila = [...jogos].sort((a, b) => Number(b.opcao || b.entreLives) - Number(a.opcao || a.entreLives));
  for (const j of fila) {
    try {
      const appId = conta.steamManual[j.id] || j.steamIdNotion || await acharAppId(j.nome);
      const d = await detalhes(appId);
      if (d) { steamInfo[j.id] = d; avisarEstado(); }
      else delete steamInfo[j.id];
    } catch { /* sem internet ou Steam fora do ar: o site segue sem capa */ }
  }
  completando = false;
}

// gêneros pela base da Twitch (IGDB): busca quem ainda não tem ou foi buscado há mais de 30 dias
const igdb = criarIgdb(() => conta.twitch || {});
let completandoIgdb = false;
async function completarIgdb() {
  if (completandoIgdb) return;
  completandoIgdb = true;
  let mudou = false;
  for (const j of jogos) {
    const atual = igdbInfo[j.id];
    if (atual && atual.nomeNotion === j.nome && Date.now() - atual.quando < 30 * 86400000) continue;
    try {
      const d = await igdb.buscar(j.nome);
      igdbInfo[j.id] = { ...(d || { generos: [] }), nomeNotion: j.nome, quando: Date.now() };
      mudou = true;
    } catch (e) { console.error("Gêneros da Twitch:", e.message); break; }
    await new Promise(r => setTimeout(r, 300)); // a IGDB aceita 4 pedidos por segundo
  }
  if (mudou) { gravarAgora("igdb.json", igdbInfo); avisarEstado(); }
  completandoIgdb = false;
}

/* ---------- o que foi ao ar na Twitch (calendário dos dias que já passaram) ---------- */
const registroLives = ler("lives.json", {}); // id da transmissão -> começo, fim, título e minutos de cada jogo
const artesLives = ler("lives-artes.json", {}); // jogo que não está na lista do Notion -> arte oficial
let assinaturaLives = "";
async function arteDoJogo(nome) {
  if (!nome || jogos.some(j => normalizar(j.nome) === normalizar(nome))) return null; // jogo da lista já tem a imagem dele
  const a = artesLives[nome];
  if (a && Date.now() - a.quando < (a.url ? 90 : 7) * 86400000) return a.url;
  let url = null;
  try { const d = await detalhes(await acharAppId(nome)); if (d && normalizar(d.nomeSteam) === normalizar(nome)) url = d.capa; } catch {}
  try { url ||= await igdb.arte(nome); } catch (e) { if (!url) return null; } // sem internet: tenta na próxima
  artesLives[nome] = { url, quando: Date.now() };
  gravar("lives-artes.json", artesLives);
  return url;
}
async function publicarLives() {
  const lista = [];
  for (const l of resumoLives(registroLives)) lista.push({ ...l, capa: await arteDoJogo(l.jogo) });
  const assinatura = JSON.stringify(lista);
  if (!lista.length || assinatura === assinaturaLives) return;
  assinaturaLives = assinatura;
  publicadorHostinger.publicar("lives", lista);
}
let proximaLeitura = 0;
async function acompanharLives() {
  try {
    const s = await twitch.liveAgora();
    if (s) anotar(registroLives, s);
    if (Date.now() > proximaLeitura) { juntarGravacoes(registroLives, await twitch.gravacoes()); proximaLeitura = Date.now() + 15 * 60000; }
    gravar("lives.json", registroLives);
    await publicarLives();
  } catch (e) { console.error("Lives da Twitch:", e.message); }
}

/* ---------- servidor ---------- */
const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".json": "application/json", ".woff2": "font/woff2", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8" };
const PAGINAS = { "/": "index.html", "/agenda": "agenda.html", "/votacao": "votacao.html", "/series": "votacao.html", "/jogos": "jogos.html", "/frequentes": "frequentes.html", "/biblioteca": "biblioteca.html", "/telao": "telao.html", "/videos": "videos.html", "/links": "links.html", "/sobre": "sobre.html", "/apoie": "apoie.html", "/anuncie": "anuncie.html", "/parcerias": "parcerias.html", "/cinema": "cinema.html", "/privacidade": "privacidade.html", "/termos": "termos.html" };

function json(res, codigo, dados) {
  res.writeHead(codigo, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(dados));
}
function lerCorpo(req) {
  return new Promise((resolve, reject) => {
    let b = "";
    req.setEncoding("utf8");
    req.on("data", c => { b += c; if (b.length > 1e5) { reject(new Error("Pedido grande demais")); req.destroy(); } });
    req.on("end", () => {
      try { const d = b ? JSON.parse(b) : {}; resolve(d && typeof d === "object" && !Array.isArray(d) ? d : {}); }
      catch { reject(new Error("JSON inválido")); }
    });
    req.on("error", reject);
  });
}
function ehLocal(req) {
  const ip = req.socket.remoteAddress || "";
  return ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1";
}
// Host certo barra "DNS rebinding" (site de fora se passando por localhost)
function hostAceito(req) {
  return HOSTS_ACEITOS.has((req.headers.host || "").toLowerCase());
}
// Origin diferente = pedido feito por outro site aberto no navegador
function origemAceita(req) {
  const o = req.headers.origin;
  return o === undefined || o === BASE;
}
function recusar(res, codigo, msg, extra = {}) {
  res.writeHead(codigo, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", ...extra });
  res.end(msg);
}
// Regras das rotas /api/admin/: só POST com JSON (e GET em /api/admin/estado), só vindas do próprio admin
function checarAdmin(req, url) {
  if (!origemAceita(req)) return [403, "Origem recusada"];
  const ehEstado = url.pathname === "/api/admin/estado";
  if (ehEstado && req.method === "GET") return null;
  if (req.method !== "POST") return [405, "Método não permitido", { Allow: ehEstado ? "GET" : "POST" }];
  const tipo = (req.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
  if (tipo !== "application/json") return [415, "Use Content-Type application/json"];
  return null;
}

/* ---------- números do canal (página Anuncie) ----------
   Twitch: seguidores pela API e, a cada 5 min com a live no ar, quantas pessoas assistem (vira média e horas do mês).
   Instagram: a rede não deixa ler sem login, então os números são digitados no admin.
   Discord, YouTube e TikTok o próprio site busca (api/numeros.php na Hostinger). */
const numeros = ler("numeros.json", {});
numeros.meses = numeros.meses || {};
numeros.instagram = numeros.instagram || {};
// até ter um mês inteiro medido aqui, vale o que o painel da Twitch mostrou (set a nov de 2026)
numeros.base = numeros.base || { mediaEspectadores: 2.8, horasMes: 88, periodo: "set a nov de 2026" };
// pico de cada live (o maior número de pessoas assistindo ao mesmo tempo); até ter 5 lives medidas, vale o que o Ric informou
numeros.base.picoMedio = numeros.base.picoMedio ?? 8;
numeros.base.maiorPico = numeros.base.maiorPico ?? 12; // pico que o Ric bate seguido
numeros.picos = numeros.picos || []; // [{ data, pico }] das últimas lives
const AMOSTRA_MIN = 5;
const mesDe = d => d.toISOString().slice(0, 7);
function picos() {
  const lista = numeros.picos.slice(-20).map(p => p.pico); // últimas 20 lives
  if (lista.length < 5) return { picoMedio: numeros.base.picoMedio, maiorPico: Math.max(numeros.base.maiorPico, ...lista) };
  return { picoMedio: Math.round(lista.reduce((a, b) => a + b, 0) / lista.length), maiorPico: Math.max(...lista) };
}
function resumoTwitch() {
  return { ...resumoMedia(), ...picos() };
}
function resumoMedia() {
  const atual = mesDe(new Date());
  // meses completos com pelo menos 10 h de live medidas; vale a média dos 3 últimos
  const medidos = Object.entries(numeros.meses).filter(([m, v]) => m < atual && v.minutos >= 600).sort().slice(-3).map(([, v]) => v);
  if (!medidos.length) return { seguidores: numeros.twitchSeguidores ?? null, mediaEspectadores: numeros.base.mediaEspectadores, horasMes: numeros.base.horasMes, fonte: "painel da Twitch, " + numeros.base.periodo };
  const amostras = medidos.reduce((a, v) => a + v.amostras, 0);
  const soma = medidos.reduce((a, v) => a + v.soma, 0);
  return {
    seguidores: numeros.twitchSeguidores ?? null,
    mediaEspectadores: Math.round((soma / amostras) * 10) / 10,
    horasMes: Math.round(medidos.reduce((a, v) => a + v.minutos, 0) / medidos.length / 60),
    fonte: `medido nos últimos ${medidos.length} ${medidos.length === 1 ? "mês" : "meses"}`
  };
}
function publicarNumeros() {
  publicadorHostinger.publicar("numeros", { twitch: resumoTwitch(), instagram: numeros.instagram, atualizado: Date.now() });
}
async function medirTwitch() {
  try {
    const n = await twitch.numerosCanal();
    if (!n) return;
    if (n.seguidores != null) numeros.twitchSeguidores = n.seguidores;
    if (n.aoVivo) {
      const m = (numeros.meses[mesDe(new Date())] = numeros.meses[mesDe(new Date())] || { amostras: 0, soma: 0, minutos: 0 });
      m.amostras++; m.soma += n.espectadores; m.minutos += AMOSTRA_MIN;
      // live em andamento: guarda o maior número visto
      numeros.sessao = numeros.sessao || { inicio: Date.now(), pico: 0 };
      numeros.sessao.pico = Math.max(numeros.sessao.pico, n.espectadores);
      numeros.sessao.ultima = Date.now();
    } else if (numeros.sessao && Date.now() - numeros.sessao.ultima > 30 * 60000) {
      // a live acabou (30 min sem voltar, para uma queda rápida não contar como duas lives): o pico dela entra na conta
      if (numeros.sessao.pico > 0) numeros.picos = [...numeros.picos, { data: numeros.sessao.inicio, pico: numeros.sessao.pico }].slice(-60);
      delete numeros.sessao;
    }
    gravarAgora("numeros.json", numeros);
    publicarNumeros();
  } catch (e) { console.error("Números da Twitch:", e.message); }
}

function estadoAdmin() {
  return {
    twitch: { ...twitch.status(), temClientId: !!conta.twitch.clientId, temSecret: !!conta.twitch.clientSecret, clientId: conta.twitch.clientId || "", custo: conta.twitch.custo || null, custoEntre: LISTAS.entre.custo(), metaSeries: LISTAS.principal.metaFixaVotos(), metaCurtos: LISTAS.entre.metaFixaVotos(), redirect: `${BASE}/auth/callback` },
    cinema: { custo: LISTAS.cinema.custo(), meta: LISTAS.cinema.metaFixaVotos(), temTmdb: !!conta.tmdb?.chave, ...fonteFilmes, filmes: filmes.length, naVotacao: LISTAS.cinema.itens().filter(f => f.opcao).length, fila: votacao.cinema.fila, assistidos: votacao.cinema.assistidos.length, rodada: votacao.cinema.rodada },
    notion: { configurado: !!conta.notion.token, databaseId: conta.notion.databaseId || DATABASE_PADRAO, ...fonte },
    hostinger: { url: hostinger.url, chaveHash: crypto.createHash("sha256").update(hostinger.chave).digest("hex"), ...publicadorHostinger.status() },
    numeros: { instagram: numeros.instagram, twitch: resumoTwitch() },
    steam: jogos.filter(j => j.opcao || j.entreLives).map(j => ({ id: j.id, nome: j.nome, appId: steamInfo[j.id]?.appId || null, nomeSteam: steamInfo[j.id]?.nomeSteam || null, manual: conta.steamManual[j.id] || null }))
  };
}

async function rotaAdmin(req, res, url) {
  const r = url.pathname.replace("/api/admin/", "");
  try {
    if (r === "estado") return json(res, 200, estadoAdmin());
    let corpo;
    try { corpo = await lerCorpo(req); } catch (e) { return json(res, 400, { erro: e.message }); }
    if (r === "twitch") {
      if (typeof corpo.clientId === "string" && corpo.clientId.trim()) conta.twitch.clientId = corpo.clientId.trim();
      if (typeof corpo.clientSecret === "string" && corpo.clientSecret.trim()) conta.twitch.clientSecret = corpo.clientSecret.trim();
      salvarConta();
      return json(res, 200, estadoAdmin());
    }
    if (r === "numeros") {
      const ig = corpo.instagram || {};
      const num = v => (v === "" || v == null ? null : Math.max(0, Math.round(Number(v)) || 0));
      numeros.instagram = { seguidores: num(ig.seguidores), visualizacoes30: num(ig.visualizacoes30), alcance30: num(ig.alcance30), interacoes30: num(ig.interacoes30), atualizado: Date.now() };
      gravarAgora("numeros.json", numeros);
      publicarNumeros();
      return json(res, 200, estadoAdmin());
    }
    if (r === "cinema/assistido" || r === "cinema/tirar") {
      const i = votacao.cinema.fila.findIndex(x => x.id === corpo.id);
      if (i < 0) return json(res, 404, { erro: "Filme não está na fila" });
      const [x] = votacao.cinema.fila.splice(i, 1);
      if (r === "cinema/assistido") votacao.cinema.assistidos.push({ ...x, assistidoEm: Date.now() }); // sessão feita
      salvarVotos(); atualizarRecompensasSozinho(); avisarEstado();          // tirar da fila: volta para a votação
      return json(res, 200, estadoAdmin());
    }
    if (r === "cinema") {
      const custo = parseInt(corpo.custo, 10), meta = parseInt(corpo.meta, 10);
      if (custo >= 1) conta.twitch.custoCinema = custo;
      if (meta >= 1) conta.twitch.metaCinema = meta;
      if (typeof corpo.tmdb === "string" && corpo.tmdb.trim()) conta.tmdb = { chave: corpo.tmdb.trim() };
      salvarConta();
      atualizarFilas();
      await sincronizarFilmes();
      completarFilmes(true);
      atualizarRecompensasSozinho();
      return json(res, 200, estadoAdmin());
    }
    if (r === "twitch/desconectar") { twitch.desconectar(); return json(res, 200, estadoAdmin()); }
    if (r === "notion") {
      if (typeof corpo.token === "string" && corpo.token.trim()) conta.notion.token = corpo.token.trim();
      if (typeof corpo.databaseId === "string" && corpo.databaseId.trim()) {
        // aceita o ID puro ou o link copiado do Notion
        const id = corpo.databaseId.replace(/-/g, "").match(/[0-9a-f]{32}/i)?.[0];
        if (!id) return json(res, 400, { erro: "ID da base inválido" });
        conta.notion.databaseId = id.toLowerCase();
      }
      salvarConta();
      await sincronizarNotion();
      return json(res, 200, estadoAdmin());
    }
    if (r === "agenda/ligar") {
      // manda a chave do Notion para o site (api/ligar-notion.php), só por clique no painel: a agenda passa a funcionar com o PC desligado
      if (!conta.notion.token) return json(res, 400, { erro: "Salve o token do Notion primeiro" });
      const destino = hostinger.url.replace(/placar\.php$/, "ligar-notion.php");
      if (!destino.startsWith("https://")) return json(res, 400, { erro: "O endereço do site precisa ser https" });
      try {
        const resp = await fetch(destino, { method: "POST", headers: { "X-Chave": hostinger.chave, "Content-Type": "application/json" }, body: JSON.stringify({ token: conta.notion.token }) });
        const d = await resp.json().catch(() => ({}));
        if (!resp.ok) return json(res, 400, { erro: d.erro === "sem-acesso"
          ? "O Notion não deixou ler a agenda. Na página Agenda de Lives, abra os três pontinhos, Conexões, e adicione a mesma conexão da base de jogos."
          : d.erro || `O site respondeu ${resp.status}` });
        return json(res, 200, { ok: true, lives: d.lives });
      } catch { return json(res, 400, { erro: "Não consegui falar com o site" }); }
    }
    if (r === "notion/sincronizar") { await sincronizarNotion(); return json(res, 200, estadoAdmin()); }
    if (r === "recompensas") {
      const custo = parseInt(corpo.custo, 10);
      if (!custo || custo < 1) return json(res, 400, { erro: "Coloque o custo do voto" });
      const custoEntre = parseInt(corpo.custoEntre, 10);
      if (corpo.custoEntre !== undefined && (!custoEntre || custoEntre < 1)) return json(res, 400, { erro: "Coloque o custo do voto entre lives" });
      conta.twitch.custo = custo;
      if (custoEntre) conta.twitch.custoEntre = custoEntre;
      const metaSeries = parseInt(corpo.metaSeries, 10);
      if (metaSeries >= 1) conta.twitch.metaSeries = metaSeries;
      const metaCurtos = parseInt(corpo.metaCurtos, 10);
      if (metaCurtos >= 1) conta.twitch.metaCurtos = metaCurtos;
      salvarConta();
      atualizarFilas();
      await atualizandoRecompensas; // não roda junto com a atualização automática
      const relatorio = await twitch.sincronizarRecompensas(itensRecompensa());
      avisarEstado();
      return json(res, 200, { relatorio, ...estadoAdmin() });
    }
    const lista = nomeLista(corpo.lista), L = LISTAS[lista];
    if (r === "votos") {
      const j = L.itens().find(x => x.id === corpo.id);
      if (!j) return json(res, 404, { erro: "Jogo não encontrado" });
      const atual = votosDe(j, lista);
      const novo = typeof corpo.valor === "number" ? corpo.valor : atual + (Number(corpo.delta) || 0);
      votacao[L.votos][j.id] = Math.min(L.metaFixaVotos(), Math.max(0, Math.round(novo) || 0)); // ajuste manual também para na meta
      if (atualizarFilas()) atualizarRecompensasSozinho();
      salvarVotos(); avisarEstado();
      return json(res, 200, estadoPublico());
    }
    if (r === "zerar") {
      const pessoas = (votacao.porPessoa = votacao.porPessoa || {});
      if (corpo.id) { votacao[L.votos][corpo.id] = 0; if (pessoas[lista]) delete pessoas[lista][corpo.id]; }
      else { votacao[L.votos] = {}; votacao[L.ultimos] = []; votacao[L.zerado] = Date.now(); pessoas[lista] = {}; }
      if (atualizarFilas()) atualizarRecompensasSozinho(); // quem saiu da fila volta a ter recompensa
      salvarVotos(); avisarEstado();
      return json(res, 200, estadoPublico());
    }
    if (r === "simular") {
      const opcoes = L.itens().filter(j => j[L.campo]);
      const nomes = ["Dani", "Isa", "Pikachu", "Max", "Kastiel", "Teste"];
      const qtd = Math.max(1, Math.min(30, parseInt(corpo.quantidade, 10) || 1));
      for (let i = 0; i < qtd; i++) {
        setTimeout(() => {
          const j = corpo.id ? opcoes.find(x => x.id === corpo.id) : opcoes[Math.floor(Math.random() * opcoes.length)];
          if (j) registrarVoto(j.id, nomes[Math.floor(Math.random() * nomes.length)] + (qtd > 1 ? "_" + (i + 1) : ""), lista);
        }, i * 120);
      }
      return json(res, 200, { ok: true });
    }
    if (r === "steam") {
      const j = jogos.find(x => x.id === corpo.id);
      if (!j) return json(res, 404, { erro: "Jogo não encontrado" });
      const novo = String(corpo.appId || "").replace(/\D/g, "");
      if (novo) conta.steamManual[j.id] = novo; else delete conta.steamManual[j.id];
      salvarConta();
      limparCache(j.nome);
      delete steamInfo[j.id];
      await completarSteam();
      return json(res, 200, estadoAdmin());
    }
    return json(res, 404, { erro: "Rota não encontrada" });
  } catch (e) {
    return json(res, 500, { erro: e.message });
  }
}

const servidor = http.createServer(async (req, res) => {
  const url = new URL(req.url, BASE);

  if (url.pathname === "/api/estado") return json(res, 200, estadoPublico());

  if (url.pathname === "/api/ao-vivo") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", "Connection": "keep-alive" });
    res.write(`event: estado\ndata: ${JSON.stringify(estadoPublico())}\n\n`);
    clientes.add(res);
    req.on("close", () => clientes.delete(res));
    return;
  }

  // tudo de configuração só responde no próprio PC, pelo endereço localhost:3000
  if (url.pathname.startsWith("/api/admin/") || url.pathname.startsWith("/auth/") || url.pathname === "/admin") {
    if (!ehLocal(req) || !hostAceito(req)) return recusar(res, 403, "Acesso só pelo PC do Ric, em " + BASE);
  }
  if (url.pathname.startsWith("/api/admin/")) {
    const erro = checarAdmin(req, url);
    if (erro) return recusar(res, ...erro);
    return rotaAdmin(req, res, url);
  }
  if (url.pathname.startsWith("/auth/") && req.method !== "GET") return recusar(res, 405, "Método não permitido", { Allow: "GET" });
  // o admin só aceita pedidos vindos de http://localhost:3000, então abre sempre por esse endereço
  if (url.pathname === "/admin" && req.headers.host !== `localhost:${PORTA}`) { res.writeHead(302, { Location: BASE + "/admin" }); return res.end(); }

  if (url.pathname === "/auth/twitch") {
    if (!conta.twitch.clientId || !conta.twitch.clientSecret) { res.writeHead(302, { Location: "/admin?erro=faltam-chaves" }); return res.end(); }
    res.writeHead(302, { Location: twitch.authUrl(`${BASE}/auth/callback`) });
    return res.end();
  }
  if (url.pathname === "/auth/callback") {
    const code = url.searchParams.get("code");
    try {
      if (!code) throw new Error(url.searchParams.get("error_description") || "Autorização cancelada");
      await twitch.trocarCodigo(code, `${BASE}/auth/callback`, url.searchParams.get("state"));
      res.writeHead(302, { Location: "/admin?twitch=ok" });
    } catch (e) {
      res.writeHead(302, { Location: "/admin?erro=" + encodeURIComponent(e.message) });
    }
    return res.end();
  }

  // vídeos e números: quem busca é o site na Hostinger; aqui no PC só repassa
  if (["/api/videos.php", "/api/numeros.php", "/api/live.php", "/api/agenda.php", "/api/playlists.php", "/api/metas.php", "/api/cineric.php", "/api/parcerias.php", "/api/cinefy.php"].includes(url.pathname)) {
    try {
      const r = await fetch(hostinger.url.replace(/placar\.php$/, url.pathname.split("/").pop()) + url.search);
      res.writeHead(r.status, { "Content-Type": "application/json; charset=utf-8" });
      return res.end(await r.text());
    } catch { res.writeHead(502); return res.end("[]"); }
  }

  // cópia das capas dos filmes (a mesma pasta existe na Hostinger)
  const capa = url.pathname.match(/^\/capas-filmes\/([a-f0-9-]+\.(jpg|png|webp|gif))$/);
  if (capa) {
    return fs.readFile(path.join(PASTA_CAPAS, capa[1]), (err, dados) => {
      if (err) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { "Content-Type": TIPOS["." + capa[2]] || "image/jpeg", "Cache-Control": "public, max-age=86400" });
      res.end(dados);
    });
  }

  // arquivos do site (/jogos/nome-do-jogo abre a página do jogo)
  const arquivo = PAGINAS[url.pathname] || (/^\/jogos\/[a-z0-9-]+\/?$/.test(url.pathname) ? "jogo.html" : /^\/parcerias\/[a-z0-9-]+\/?$/.test(url.pathname) ? "parceria.html" : url.pathname.slice(1));
  const caminho = url.pathname === "/admin" ? ADMIN_HTML : path.resolve(PUBLICO, arquivo);
  if (caminho !== ADMIN_HTML && !caminho.startsWith(PUBLICO + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(caminho, (err, dados) => {
    if (err) {
      return fs.readFile(path.join(PUBLICO, "404.html"), (e2, pagina404) => {
        res.writeHead(404, { "Content-Type": e2 ? "text/plain; charset=utf-8" : "text/html; charset=utf-8" });
        res.end(e2 ? "Página não encontrada" : pagina404);
      });
    }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(caminho)] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(dados);
  });
});

servidor.listen(PORTA, "127.0.0.1", async () => {
  console.log("");
  console.log("  Votação do próximo jogo rodando");
  console.log(`  Site:     ${BASE}/`);
  console.log(`  Telão:    ${BASE}/telao`);
  console.log(`  Entre lives:  ${BASE}/telao?lista=entre`);
  console.log(`  Admin:    ${BASE}/admin`);
  console.log("");
  console.log("  Deixe esta janela aberta durante a live.");
  atualizarFilas();
  abrirAdmin(); // só agora, com o servidor já respondendo (antes o navegador chegava cedo e dava "conexão recusada")
  await sincronizarNotion();
  completarSteam();
  completarIgdb();
  twitch.iniciar();
  setInterval(sincronizarNotion, 2 * 60 * 1000); // mudanças no Notion aparecem em até 2 minutos
  setTimeout(medirTwitch, 20000); // dá tempo da Twitch conectar
  setInterval(medirTwitch, AMOSTRA_MIN * 60 * 1000);
  setTimeout(acompanharLives, 15000);
  setInterval(acompanharLives, 2 * 60 * 1000);
});

// Ctrl+C, fechar a janela no X (SIGHUP) e desligar o PC: grava tudo antes de sair
function sair() {
  try { gravarAgora("votos.json", votacao); } catch {}
  gravarPendentes();
  process.exit(0);
}
["SIGINT", "SIGHUP", "SIGBREAK", "SIGTERM"].forEach(s => process.on(s, sair));
process.on("uncaughtException", e => console.error("Erro:", e.message));
process.on("unhandledRejection", e => console.error("Erro:", e?.message || e));
// o atalho (iniciar.bat) liga ABRIR_ADMIN para o admin abrir no navegador quando tudo estiver pronto
function abrirAdmin() {
  if (process.env.ABRIR_ADMIN !== "1") return;
  try { spawn("cmd", ["/c", "start", "", `${BASE}/admin`], { detached: true, stdio: "ignore" }).unref(); } catch {}
}
servidor.on("error", e => {
  if (e.code === "EADDRINUSE") {
    console.error(`\n  A votação já está aberta em outra janela. Abrindo o admin dela.\n`);
    abrirAdmin();
  } else console.error("Erro:", e.message);
  setTimeout(() => process.exit(1), 500); // meio segundo para o navegador abrir
});
