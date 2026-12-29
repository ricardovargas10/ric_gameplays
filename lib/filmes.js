// Capa, sinopse e ficha dos filmes do cinema.
// Com a chave do TMDB (admin): imagem 16:9 de cena do filme, pôster, sinopse em português, gêneros e duração.
// Sem a chave: Wikipédia em português (sinopse do resumo e o pôster).
// O que estiver preenchido no Notion (Sinopse, Capa) sempre vale por cima.

const UA = { "User-Agent": "ric-gameplays-site/1.0" };
const limpar = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

async function tmdb(caminho, chave) {
  const v4 = chave.startsWith("eyJ"); // chave de leitura (token) ou chave da API (v3)
  const url = `https://api.themoviedb.org/3${caminho}${caminho.includes("?") ? "&" : "?"}language=pt-BR${v4 ? "" : "&api_key=" + encodeURIComponent(chave)}`;
  const r = await fetch(url, { headers: v4 ? { Authorization: "Bearer " + chave } : {} });
  if (r.status === 401) throw new Error("Chave do TMDB recusada");
  if (!r.ok) throw new Error("TMDB respondeu " + r.status);
  return r.json();
}

// "https://www.imdb.com/title/tt0816692/" -> "tt0816692"
export const idImdb = url => String(url || "").match(/tt\d{6,10}/)?.[0] || null;

async function peloTmdb(f, chave) {
  let r = null;
  // com o link do IMDb no Notion, acha exatamente aquele filme
  if (f.imdb) r = (await tmdb(`/find/${f.imdb}?external_source=imdb_id`, chave)).movie_results?.[0] || null;
  if (!r) {
    let busca = await tmdb(`/search/movie?query=${encodeURIComponent(f.nome)}${f.ano ? "&year=" + f.ano : ""}`, chave);
    if (!busca.results?.length && f.ano) busca = await tmdb(`/search/movie?query=${encodeURIComponent(f.nome)}`, chave);
    const alvo = limpar(f.nome);
    r = busca.results?.find(x => limpar(x.title) === alvo || limpar(x.original_title) === alvo) || busca.results?.[0];
  }
  if (!r) return null;
  const d = await tmdb(`/movie/${r.id}`, chave);
  const img = (p, tam) => (p ? `https://image.tmdb.org/t/p/${tam}${p}` : null);
  return {
    titulo: d.title, tituloOriginal: d.original_title,
    capa: img(d.backdrop_path, "w1280"), // só cena 16:9; pôster (vertical, com texto) não serve de capa
    poster: img(d.poster_path, "w500"),
    sinopse: d.overview || null,
    generos: (d.genres || []).map(g => g.name),
    duracao: d.runtime || null,
    ano: d.release_date ? Number(d.release_date.slice(0, 4)) : null,
    nota: d.vote_average ? Math.round(d.vote_average * 10) / 10 : null,
    fonte: "tmdb", tmdbId: d.id, imdb: d.imdb_id || f.imdb || null
  };
}

async function pelaWikipedia(f) {
  const termo = `${f.nome} filme${f.ano ? " " + f.ano : ""}`;
  const s = await (await fetch(`https://pt.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(termo)}&srlimit=5&format=json`, { headers: UA })).json();
  // só aceita página que fala de filme (evita pegar o livro ou o jogo com o mesmo nome)
  for (const r of s.query?.search || []) {
    const d = await (await fetch(`https://pt.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(r.title.replace(/ /g, "_"))}`, { headers: UA })).json();
    if (!/\bfilme\b|longa-metragem/i.test(d.extract || "")) continue;
    return {
      titulo: d.title, capa: null, poster: d.originalimage?.source || d.thumbnail?.source || null,
      sinopse: d.extract || null, generos: [], duracao: null, ano: null, nota: null, fonte: "wikipedia", pagina: d.content_urls?.desktop?.page || null, imdb: f.imdb || null
    };
  }
  return null;
}

export async function infoFilme(f, chaveTmdb) {
  if (chaveTmdb) {
    const d = await peloTmdb(f, chaveTmdb);
    if (d) return d;
  }
  return pelaWikipedia(f);
}
