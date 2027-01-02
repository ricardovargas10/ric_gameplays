// Opções de voto (Votação e Cinema): todas com o mesmo tamanho e as mesmas informações, um ponto por voto, ao vivo.
// No voto novo, o número mostra o nome de quem votou (roleta).
import { ordenar, posicoes } from "./ao-vivo.js";
import { CANAL, esc } from "./componentes.js";
import { antesDeReordenar } from "./animacoes.js";
import { Roleta } from "./roleta.js";
import { historia } from "./textos-jogos.js";
import { cena, nomeDe, linkDe, pontosVotos, metaDePontos, textoVoto } from "./pecas.js";

/* as primeiras frases, sem cortar no meio */
function resumo(texto, limite = 190) {
  const frases = String(texto || "").match(/[^.!?]+[.!?]+(\s|$)/g) || (texto ? [texto] : []);
  let r = "";
  for (const f of frases) { if (r && r.length + f.length > limite) break; r += f; }
  return r.trim();
}
const idTrailer = url => String(url || "").match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/)?.[1];

/* tipo: "Jogo" ou "Filme" (começo do nome da recompensa na Twitch) */
export function criarOpcoes(box, tipo) {
  const cartoes = new Map();
  function criar(j) {
    const el = document.createElement("article"), trailer = idTrailer(j.trailer), jogo = tipo === "Jogo";
    el.className = "opcao";
    el.innerHTML = `
      ${trailer ? `<button type="button" class="cena" aria-label="Assista ao trailer de ${esc(j.nome)}">${cena(j)}<span class="toca toca--menor"></span></button>` : `<${jogo ? `a href="${linkDe(j)}" aria-label="Conheça o jogo ${esc(j.nome)}"` : "div"} class="cena">${cena(j)}</${jogo ? "a" : "div"}>`}
      <div class="opcao-texto">
        <div class="opcao-nome"><h3 class="n">${nomeDe(j)}</h3><p class="mut s">${esc((jogo ? (j.generos || []).slice(0, 2) : [j.ano, j.duracaoTexto, j.generos?.[0]]).filter(Boolean).join(", "))}</p></div>
        <p>${esc(jogo ? historia(j) : resumo(j.sinopse))}</p>
        <div class="placar"><p><span class="quantos"><span class="num"></span> <span class="txt"></span></span>${j.semMeta ? "" : `<span class="mut s">${j.metaVotos} para vencer</span>`}</p><div class="area-pontos"></div></div>
        <div class="botoes"><a class="botao botao--escuro" href="${CANAL.twitch}" target="_blank" rel="noopener">Vote na Twitch</a>${jogo ? `<a class="botao" href="${linkDe(j)}">Conheça o jogo</a>` : j.imdbUrl ? `<a class="botao" href="${esc(j.imdbUrl)}" target="_blank" rel="noopener">Veja no IMDb</a>` : ""}</div>
      </div>`;
    if (trailer) el.querySelector("button.cena").addEventListener("click", e => {
      const caixa = document.createElement("div");
      caixa.className = "cena";
      caixa.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${trailer}?autoplay=1" title="Trailer de ${esc(j.nome)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
      e.currentTarget.replaceWith(caixa);
    });
    return { el, roleta: new Roleta(el.querySelector(".num")), votos: null };
  }
  return {
    desenhar(opcoes, vazio) {
      const ordem = ordenar(opcoes), pos = posicoes(ordem);
      if (!ordem.length) { box.innerHTML = `<p class="lead">${vazio}</p>`; cartoes.clear(); return; }
      if (!cartoes.size) box.innerHTML = "";
      const deslizar = antesDeReordenar(box), ids = new Set(ordem.map(j => j.id));
      for (const [id, l] of cartoes) if (!ids.has(id)) { l.el.remove(); cartoes.delete(id); }
      ordem.forEach((j, i) => {
        let l = cartoes.get(j.id);
        if (!l) cartoes.set(j.id, l = criar(j));
        const texto = textoVoto(j, pos[i].lider), comNumero = /^\d/.test(texto);
        l.el.querySelector(".num").hidden = !comNumero;
        l.el.querySelector(".txt").textContent = comNumero ? texto.replace(/^\d+ /, "") : texto;
        l.el.querySelector(".quantos").classList.toggle("mut", !j.votos);
        l.roleta.definir(j.votos);
        const meta = metaDePontos(j);
        if (l.votos !== j.votos || l.meta !== meta) {
          const area = l.el.querySelector(".area-pontos");
          area.innerHTML = pontosVotos(j.votos, meta, "pontos--resumo");
          if (l.votos != null) for (let k = l.votos; k < j.votos; k++) area.firstChild.children[k]?.classList.add("novo");
          Object.assign(l, { votos: j.votos, meta });
        }
        if (box.children[i] !== l.el) box.insertBefore(l.el, box.children[i] || null);
      });
      deslizar();
    },
    votar(v) {
      const l = cartoes.get(v.jogoId);
      if (!l) return;
      l.el.querySelector(".num").hidden = false;
      l.roleta.votar(v.quem, v.votos);
    }
  };
}

/* últimos votos, só dos itens que estão na disputa; votos seguidos da mesma pessoa viram um item */
export function desenharVotos(sec, box, ultimos = [], opcoes = []) {
  const vale = new Set(opcoes.map(o => o.id)), grupos = [];
  for (const u of ultimos.filter(u => vale.has(u.jogoId))) {
    const g = grupos.find(x => x.quem === u.quem && x.jogoId === u.jogoId);
    if (g) g.n = Math.max(g.n + (g.contado ? 0 : 1), u.n || 0); else grupos.push({ ...u, n: u.n || 1, contado: !!u.n });
  }
  sec.hidden = !grupos.length;
  box.innerHTML = grupos.slice(0, 6).map(g => `<li><div class="linha"><span class="m">${esc(g.quem)} <span class="mut" style="font-weight: 400">votou em ${esc(g.jogo)}</span></span><span class="fim">${g.n} ${g.n === 1 ? "voto" : "votos"}</span></div></li>`).join("");
}
