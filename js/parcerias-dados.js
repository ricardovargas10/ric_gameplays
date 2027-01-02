// Jogos recebidos de estúdios: a lista vem do Notion (api/parcerias.php) e os detalhes públicos de dados/parcerias.json.
// O que estiver preenchido no Notion vale mais que o arquivo. Teste: node testes/parcerias.mjs
const limpo = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const nomeSlug = s => limpo(s).replace(/&/g, " e ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

/* ---------- países: o nome em português do Notion vira o código de duas letras do mapa e das bandeiras ---------- */
const APELIDOS = { eua: "us", inglaterra: "gb", escocia: "gb", holanda: "nl", "coreia do sul": "kr", tchequia: "cz", "republica tcheca": "cz", russia: "ru" };
// só os códigos que têm bandeira e desenho no mapa: o Safari ainda conhece códigos antigos (o Vietnã, por exemplo, tinha outro)
const CODIGOS = "adaeafagaialamaoarasatauawaxazbabbbdbebfbgbhbibjblbmbnbobrbsbtbwbybzcacdcfcgchcickclcmcncocrcucvcwcyczdedjdkdmdodzeceeegeheresetfifjfkfmfofrgagbgdgeggghglgmgngqgrgsgtgugwgyhkhmhnhrhthuidieiliminioiqirisitjejmjojpkekgkhkikmknkpkrkwkykzlalblclilklrlsltlulvlymamcmdmemfmgmhmkmlmmmnmompmrmsmtmumvmwmxmymznancnenfngninlnonpnrnunzompapepfpgphpkplpmpnprpsptpwpyqarorsrurwsasbscsdsesgshsiskslsmsnsosrssstsvsxsysztctdtftgthtjtltmtntotrtttwtzuaugusuyuzvavcvevgvivnvuwfwsyezazmzw";
let nomes;
export function codigoDoPais(nome) {
  const n = limpo(nome);
  if (!n) return null;
  if (APELIDOS[n]) return APELIDOS[n];
  if (!nomes) {
    nomes = new Map();
    const pt = new Intl.DisplayNames("pt-BR", { type: "region" });
    for (const c of CODIGOS.match(/../g)) nomes.set(limpo(pt.of(c.toUpperCase())), c);
  }
  return nomes.get(n) || null;
}
export const nomeDoPais = (codigo, idioma = "pt") => (idioma === "en" && codigo === "tr" ? "Turkey" : new Intl.DisplayNames(idioma === "en" ? "en" : "pt-BR", { type: "region" }).of(codigo.toUpperCase()));

/* ---------- jogo pronto para a página ---------- */
export function juntar(lista, extras, idioma = "pt") {
  return (lista || []).map(j => {
    const slug = nomeSlug(j.nome), x = extras?.[slug] || {}, t = x[idioma] || {}, codigo = codigoDoPais(j.pais);
    const video = j.video || x.video || null;
    return {
      ...j, slug, codigo, pais: codigo ? nomeDoPais(codigo, idioma) : j.pais, cidade: (idioma === "en" ? x.cidadeEn : x.cidade) || null,
      capa: j.capa || x.capa || null, steam: j.steam || x.steam || null, video, videoEm: x.videoEm || null, corte: j.corte || x.corte || null,
      curtos: x.curtos || 0, linkCurtos: x.linkCurtos || null, kit: x.kit || null, live: x.live || null,
      texto: (idioma === "en" ? j.textoEn : j.textoPt) || t.texto || null, jogadores: t.jogadores || null, lancamento: t.lancamento || null, extra: t.extra || null,
      publicados: (video ? 1 : 0) + (x.curtos || 0)
    };
  }).sort((a, b) => b.publicados - a.publicados);
}
/* "A jogar", "Publicando" e "Concluída" no Notion -> o que o site mostra */
export const SITUACAO = { pt: { "A jogar": "Em breve", "Publicando": "Em andamento", "Concluída": "Concluída" }, en: { "A jogar": "Coming soon", "Publicando": "In progress", "Concluída": "Completed" } };
/* a imagem guardada no site tem duas versões: o navegador baixa só a do tamanho certo */
export const srcs = (url, tamanhos) => (/^\/img\/jogos\/.+\.webp$/.test(url || "") ? ` srcset="${url.replace(/\.webp$/, "-p.webp")} 640w, ${url} 1232w" sizes="${tamanhos}"` : "");
export const idVideo = url => String(url || "").match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1] || null;
export async function buscarParcerias(idioma = "pt") {
  const pega = u => fetch(u).then(r => (r.ok ? r.json() : Promise.reject(new Error(u))));
  const [lista, extras] = await Promise.all([pega("/api/parcerias.php"), pega("/dados/parcerias.json").catch(() => ({}))]);
  return juntar(lista, extras, idioma);
}
