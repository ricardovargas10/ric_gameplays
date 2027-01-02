// Prévia do site novo no PC (http://localhost:3100), sem tocar no site no ar nem no servidor de votos.
// Serve public/, repassa /api/* para o servidor de votos (porta 3000) e lê vídeos, agenda e placar do site no ar.
// Uso: node previa.js
// CineRic, parcerias e agenda: com DADOS=<pasta>, lê cineric.json, parcerias.json e agenda.ics dessa pasta; sem ela, lê do site no ar.
// No endereço da página: ?aovivo simula a live, ?metas usa metas de exemplo, ?cine=<status> mostra o mês temático de exemplo e ?semnotion simula o Notion fora do ar.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "public");
const PORTA = Number(process.env.PORTA || 3100);
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".json": "application/json" };

// as playlists como a Hostinger faz em api/playlists.php (mesma lógica, para testar no PC)
const pegar = u => fetch(u, { headers: { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36", "Accept-Language": "pt-BR,pt;q=0.9" } }).then(r => r.text());
const cartoes = no => (no && typeof no === "object" ? (no.lockupViewModel ? [no.lockupViewModel] : Object.values(no).flatMap(cartoes)) : []);
const dadosDaPagina = h => { const m = "var ytInitialData = ", i = h.indexOf(m) + m.length; return JSON.parse(h.slice(i, h.indexOf(";</script>", i))); };
async function primeiroEpisodio(id, quantos) {
  const v = (await pegar(`https://www.youtube.com/feeds/videos.xml?playlist_id=${id}`)).split("<entry>").slice(1)
    .map(e => [e.match(/<yt:videoId>([^<]+)/)[1], e.match(/<published>([^<]+)/)[1]]).sort((a, b) => a[1].localeCompare(b[1]));
  if (!v.length) return null;
  const novos = v.map(x => x[0]);
  if (quantos <= v.length) return [...v[0], novos];
  const ids = cartoes(dadosDaPagina(await pegar(`https://www.youtube.com/playlist?list=${id}`))).filter(l => l.contentType === "LOCKUP_CONTENT_TYPE_VIDEO").map(l => l.contentId);
  const um = ids.indexOf(v[0][0]) > ids.indexOf(v.at(-1)[0]) ? ids.at(-1) : ids[0];
  return [um, (await pegar(`https://www.youtube.com/watch?v=${um}`)).match(/"publishDate":"(\d{4}-\d\d-\d\d)/)?.[1] || v[0][1], novos];
}
let playlistsProntas, placar;
const playlists = () => (playlistsProntas ||= (async () => Promise.all(cartoes(dadosDaPagina(await pegar("https://www.youtube.com/@ric_gameplays/playlists")))
  .filter(l => l.contentType === "LOCKUP_CONTENT_TYPE_PLAYLIST").map(async l => {
    const quantos = Number(JSON.stringify(l).match(/"text":"(\d+) v/)?.[1] || 1), um = await primeiroEpisodio(l.contentId, quantos);
    return { id: l.contentId, titulo: l.metadata.lockupMetadataViewModel.title.content, quantos, ano: um ? Number(um[1].slice(0, 4)) : null, primeiro: um?.[0] || null, videos: um?.[2] || [] };
  })))());

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/api/live.php" && /[?&]aovivo/.test(req.headers.referer || "")) { // ?aovivo simula a live no ar
    res.writeHead(200, { "Content-Type": "application/json" }); res.end('{"aoVivo":true,"url":"https://twitch.tv/ric_gameplays"}'); return;
  }
  if (url.pathname.startsWith("/capas-filmes/")) { // capas do cinema: as que estão no site
    try { const r = await fetch("https://ricgameplays.com.br" + url.pathname); res.writeHead(r.status, { "Content-Type": r.headers.get("content-type") || "image/jpeg" }); res.end(Buffer.from(await r.arrayBuffer())); } catch { res.writeHead(502); res.end(); }
    return;
  }
  if (["/api/live.php", "/api/numeros.php", "/api/videos.php"].includes(url.pathname)) { try { res.writeHead(200, { "Content-Type": "application/json" }); res.end(await (await fetch("https://ricgameplays.com.br" + url.pathname + url.search)).text()); } catch { res.writeHead(502); res.end("{}"); } return; }
  if (url.pathname === "/api/cinefy.php") { // a mesma lista que api/cinefy.php lê
    try {
      const d = await (await fetch("https://api.cinefy.gg/v2/channels/ric_gameplays/videos?limit=6&order=recent")).json();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify(d.items.map(v => ({ id: v.id, titulo: v.title, imagem: `https://cdn.cinefy.gg/videos/${v.id}/thumbnail/${v.thumbnail}?width=960&format=webp&quality=70`, url: "https://cinefy.gg/watch/" + v.id, data: v.publishedAt }))));
    } catch { res.writeHead(502); res.end("[]"); }
    return;
  }
  if (url.pathname === "/api/metas.php") { // com ?metas no endereço da página, usa metas de exemplo
    try {
      const d = /[?&]metas/.test(req.headers.referer || "") ? JSON.parse(fs.readFileSync(path.join(RAIZ, "../testes/metas-exemplo.json"), "utf8"))
        : (await (await fetch("https://api.incentive.gg/v2/creators/ric_gameplays/interactions")).json()).filter(m => m.kind === "goal").map(m => ({
          id: m.id, nome: m.name, texto: m.description, imagem: m.image && `https://cdn.incentive.gg/interactions/goals/${m.id}/${m.image}`,
          url: `https://incentive.gg/ric_gameplays/meta/${m.slug}`, atual: m.goal.currentAmount, alvo: m.goal.targetAmount }));
      res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify(d));
    } catch { res.writeHead(502); res.end("[]"); }
    return;
  }
  const de = req.headers.referer || "", guardado = f => process.env.DADOS && fs.existsSync(path.join(process.env.DADOS, f)) && fs.readFileSync(path.join(process.env.DADOS, f), "utf8");
  if (["/api/cineric.php", "/api/parcerias.php"].includes(url.pathname)) {
    const nome = url.pathname.slice(5, -4) + ".json", status = decodeURIComponent(de.match(/[?&]cine=([^&]+)/)?.[1] || "");
    if (/[?&]semnotion/.test(de)) { res.writeHead(502, { "Content-Type": "application/json" }); res.end('{"erro":"o Notion não respondeu"}'); return; }
    try {
      let d = nome === "cineric.json" && status ? fs.readFileSync(path.join(RAIZ, "../testes/cineric-exemplo.json"), "utf8") : guardado(nome) || await (await fetch("https://ricgameplays.com.br" + url.pathname)).text();
      if (status && nome === "cineric.json") { const x = JSON.parse(d); x.sessoes.find(s => s.tipo === "Combo").status = status; if (status === "Exibindo") x.sessoes.find(s => s.tipo === "Combo").data = "2026-12-25"; d = JSON.stringify(x); }
      res.writeHead(200, { "Content-Type": "application/json" }); res.end(d);
    } catch { res.writeHead(502); res.end("{}"); }
    return;
  }
  if (url.pathname === "/ingresso.jpg" && process.env.DADOS) { try { res.writeHead(200, { "Content-Type": "image/jpeg" }); res.end(fs.readFileSync(path.join(process.env.DADOS, "ingresso.jpg"))); } catch { res.end(); } return; }
  if (url.pathname === "/api/agenda.php") { // com ?exemplo no endereço da página, usa a agenda de teste
    try {
      const ics = /\?exemplo/.test(req.headers.referer || "") ? fs.readFileSync(path.join(RAIZ, "../testes/agenda-exemplo.ics"), "utf8")
        : guardado("agenda.ics") || await (await fetch("https://ricgameplays.com.br/api/agenda.php")).text(); // a agenda publicada
      res.writeHead(200, { "Content-Type": "text/calendar; charset=utf-8" }); res.end(ics);
    } catch { res.writeHead(502); res.end(); }
    return;
  }
  if (url.pathname === "/api/playlists.php") {
    try { const d = JSON.stringify(await playlists()); res.writeHead(200, { "Content-Type": "application/json" }); res.end(d); }
    catch (e) { console.error("playlists:", e.message); playlistsProntas = null; res.writeHead(502); res.end("[]"); }
    return;
  }
  if (url.pathname === "/api/placar.php") { // o placar publicado, guardado por 2 s para várias abas abertas
    try {
      if (!placar || Date.now() - placar.t > 2000) placar = { t: Date.now(), dados: fetch("https://ricgameplays.com.br/api/placar.php?t=" + Date.now()).then(r => r.text()) };
      let d = await placar.dados;
      if (/[?&]semjogo/.test(req.headers.referer || "")) { const x = JSON.parse(d); if (x.placar) x.placar.jogandoAgora = []; d = JSON.stringify(x); } // ?semjogo mostra a Início sem jogo longo em andamento
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(d);
    } catch { placar = null; res.writeHead(502); res.end("{}"); }
    return;
  }
  if (url.pathname.startsWith("/api/")) { // placar ao vivo: o servidor de votos responde
    const p = http.request({ host: "127.0.0.1", port: 3000, path: req.url, method: req.method, headers: { ...req.headers, host: "localhost:3000" } }, r => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    p.on("error", () => {
      if (res.headersSent) { res.end(); return; } // o programa de votação fechou no meio: a página reconecta sozinha
      if (url.pathname !== "/api/ao-vivo") { res.writeHead(502); res.end(); return; }
      // servidor de votos desligado: usa o placar publicado no site, no mesmo formato do servidor
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store" });
      let visto = 0;
      const buscar = async () => {
        try {
          const d = await (await fetch("https://ricgameplays.com.br/api/placar.php?t=" + Date.now())).json();
          if (d.atualizado !== visto && d.placar) { visto = d.atualizado; res.write(`event: estado\ndata: ${JSON.stringify({ ...d.placar, atualizado: d.atualizado, biblioteca: d.biblioteca || [] })}\n\n`); }
        } catch {}
      };
      buscar();
      const t = setInterval(buscar, 3000);
      req.on("close", () => clearInterval(t));
    });
    req.pipe(p);
    return;
  }
  let arq = path.join(RAIZ, /^\/jogos\/[a-z0-9-]+\/?$/.test(url.pathname) ? "jogo.html" : /^\/parcerias\/[a-z0-9-]+\/?$/.test(url.pathname) ? "parceria.html" : decodeURIComponent(url.pathname));
  if (!arq.startsWith(RAIZ)) { res.writeHead(403); res.end(); return; }
  if (fs.existsSync(arq) && fs.statSync(arq).isDirectory()) arq = path.join(arq, "index.html");
  if (!fs.existsSync(arq) && fs.existsSync(arq + ".html")) arq += ".html";
  if (!fs.existsSync(arq)) { res.writeHead(404); res.end("não achei"); return; }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(arq)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(arq).pipe(res);
}).listen(PORTA, "127.0.0.1", () => console.log(`Prévia em http://localhost:${PORTA}`));
