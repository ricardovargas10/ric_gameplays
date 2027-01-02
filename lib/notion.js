// Lê a base "Ideias de jogos" do Notion.
const VERSAO = "2025-09-03";

function texto(prop) {
  if (!prop) return "";
  const partes = prop.title || prop.rich_text || [];
  return partes.map(p => p.plain_text).join("").trim();
}
function selecao(prop) {
  if (!prop) return null;
  return prop.select?.name || prop.status?.name || null;
}
function numero(prop) {
  return prop && typeof prop.number === "number" ? prop.number : null;
}
function arquivoUrl(prop) {
  if (!prop) return null;
  if (prop.url) return prop.url;
  const f = prop.files?.[0];
  return f ? (f.external?.url || f.file?.url || null) : null;
}
function capaDaPagina(p) {
  const c = p.cover;
  return c ? (c.external?.url || c.file?.url || null) : null;
}

export function mapearPagina(p) {
  const pr = p.properties || {};
  const steamProp = pr["Steam ID"];
  const steamId = steamProp
    ? (typeof steamProp.number === "number" ? String(steamProp.number) : texto(steamProp) || null)
    : null;
  // Categoria (antes "Frequência"): "Série" entra na votação; "Frequente" (antes "Fixo" ou "De vez em quando")
  // é jogo de sempre, fica fora das votações e sem recompensa. Os jogos curtos viraram frequentes.
  // Os nomes antigos das colunas continuam aceitos, para a troca no Notion não quebrar nada.
  // Zerado vale mais que a categoria: o jogo sai dos frequentes e vai para Zerados. "Feito" é outra coisa (jogado, sem zerar).
  const status = selecao(pr["Status"]);
  const categoria = status === "Zerado" ? "Série" : selecao(pr["Categoria"] || pr["Frequência"]);
  const frequente = ["Frequente", "Fixo", "De vez em quando"].includes(categoria);
  return {
    id: p.id.replace(/-/g, ""),
    nome: texto(pr["Nome"]),
    frequente,
    opcao: (pr["Na votação?"] || pr["É opção?"])?.checkbox === true && !frequente,
    entreLives: false, // não existe mais votação de jogos curtos
    status,
    tipo: selecao(pr["Modo"] || pr["Tipo"]),
    plataforma: selecao(pr["Plataforma"]),
    frequencia: categoria,
    preco: numero(pr["Preço"]),
    promo: numero(pr["Promo"]),
    // colunas opcionais: se você criar no Notion, o site usa
    sinopseNotion: texto(pr["Sinopse"]) || null,
    capaNotion: arquivoUrl(pr["Capa"]) || capaDaPagina(p),
    steamIdNotion: steamId,
    afiliado: pr["Link de afiliado"]?.url || null, // se existir, o botão da loja passa a usar este link
    url: p.url
  };
}

async function notion(token, caminho, corpo) {
  const r = await fetch("https://api.notion.com/v1" + caminho, {
    method: corpo ? "POST" : "GET",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Notion-Version": VERSAO,
      "Content-Type": "application/json"
    },
    body: corpo ? JSON.stringify(corpo) : undefined
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(r.status === 404
      ? "Base não encontrada. Ligue a integração na página @ric_chico (três pontinhos > Conexões)."
      : d.message || `Notion respondeu ${r.status}`);
    e.status = r.status;
    throw e;
  }
  return d;
}

// Desde a versão 2025-09-03 a base ("database") guarda uma ou mais fontes de dados
// ("data sources"), e a consulta é feita na fonte. O ID salvo pode ser de qualquer uma das duas.
async function acharFonte(token, id) {
  try {
    const base = await notion(token, `/databases/${id}`);
    const fonte = base.data_sources?.[0];
    if (!fonte) throw new Error("A base não tem fonte de dados");
    return fonte.id;
  } catch (e) {
    if (e.status !== 404 && e.status !== 400) throw e;
    await notion(token, `/data_sources/${id}`); // talvez o ID já seja da fonte de dados
    return id;
  }
}

export async function buscarJogos({ token, databaseId }) {
  const fonte = await acharFonte(token, databaseId);
  const jogos = [];
  let cursor;
  do {
    const d = await notion(token, `/data_sources/${fonte}/query`, cursor ? { start_cursor: cursor, page_size: 100 } : { page_size: 100 });
    d.results.forEach(p => { if (p.object !== "page") return; const j = mapearPagina(p); if (j.nome) jogos.push(j); });
    cursor = d.has_more ? d.next_cursor : null;
  } while (cursor);
  return jogos;
}

// Filmes do cinema: a base de filmes do Ric (biblioteca_filmes_database). Entram na votação os com "Votação?" marcado.
const multi = prop => (prop?.multi_select || []).map(o => o.name);
export function mapearFilme(p) {
  const pr = p.properties || {};
  const lancamento = pr["Lançamento"]?.date?.start || null;
  return {
    id: p.id.replace(/-/g, ""),
    nome: texto(pr["Título (BR)"]) || texto(pr["Nome"]),
    original: texto(pr["Título Original"]) || null,
    categoria: selecao(pr["Categoria"]),
    opcao: (pr["Votação?"] || pr["Na votação?"])?.checkbox === true,
    status: selecao(pr["Status"]),
    ano: lancamento ? Number(lancamento.slice(0, 4)) : numero(pr["Ano"]),
    duracaoTexto: texto(pr["Duração"]) || null,
    generos: multi(pr["Gênero"]),
    direcao: multi(pr["Diretor (a)"]),
    elenco: multi(pr["Elenco principal"]),
    notaImdb: texto(pr["Nota IMDb"]) || null,
    sinopseNotion: null, // vem de dentro do cartão (seção "Sinopse"), lida em buscarFilmes
    // a imagem da coluna Capa (cena do filme escolhida pelo Ric) vem antes da capa da página;
    // o link de arquivo do Notion expira em 1 hora, então o servidor guarda uma cópia (ver guardarCapasFilmes)
    capaNotion: arquivoUrl(pr["Capa"]) || capaDaPagina(p),
    imdbUrl: (pr["IMDB"] || pr["IMDb"])?.url || null,
    trailer: pr["Trailer"]?.url || null,
    url: p.url
  };
}
export async function buscarFilmes({ token, databaseId }) {
  const fonte = await acharFonte(token, databaseId);
  const filmes = [];
  let cursor;
  do {
    const d = await notion(token, `/data_sources/${fonte}/query`, cursor ? { start_cursor: cursor, page_size: 100 } : { page_size: 100 });
    d.results.forEach(p => { if (p.object !== "page") return; const f = mapearFilme(p); if (f.nome) filmes.push(f); });
    cursor = d.has_more ? d.next_cursor : null;
  } while (cursor);
  // a sinopse fica no texto do cartão, embaixo do título "Sinopse": lê só dos filmes da votação
  for (const f of filmes) if (f.opcao) f.sinopseNotion = await sinopseDoCartao(token, f.id).catch(() => null);
  return filmes;
}

// filmes que já têm data na Agenda de Lives (coluna Filme): saem da votação
const AGENDA = "44518ed4-dd2a-81a6-bc24-000b83b3999e";
export async function buscarFilmesMarcados({ token }) {
  const ids = new Set();
  let cursor;
  do {
    const d = await notion(token, `/data_sources/${AGENDA}/query`, { page_size: 100, filter: { property: "Filme", relation: { is_not_empty: true } }, ...(cursor ? { start_cursor: cursor } : {}) });
    d.results.forEach(p => (p.properties?.Filme?.relation || []).forEach(r => ids.add(r.id.replace(/-/g, ""))));
    cursor = d.has_more ? d.next_cursor : null;
  } while (cursor);
  return [...ids];
}

// texto embaixo do título "Sinopse" até o próximo título ou linha divisória ("Texto aqui" do modelo não conta)
async function sinopseDoCartao(token, pageId) {
  const d = await notion(token, `/blocks/${pageId}/children?page_size=50`);
  let dentro = false;
  const partes = [];
  for (const b of d.results || []) {
    const t = b.type;
    if (/^heading_/.test(t)) {
      if (dentro) break;
      dentro = /sinopse/i.test(texto(b[t]));
      continue;
    }
    if (!dentro) continue;
    if (t === "divider") break;
    const linha = texto(b[t]);
    if (linha && !/^texto aqui$/i.test(linha)) partes.push(linha);
  }
  return partes.join("\n\n") || null;
}
