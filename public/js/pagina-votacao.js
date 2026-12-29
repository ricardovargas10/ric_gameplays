// Votação dos jogos (/votacao): um ponto por voto, ao vivo.
import { conectar } from "./ao-vivo.js";
import { atualizadoEm } from "./util.js";
import { criarOpcoes, desenharVotos } from "./opcoes.js";
import { etapas } from "./pecas.js";

const $ = id => document.getElementById(id), lista = criarOpcoes($("opcoes"), "Jogo");
const trocar = (cls, v) => { if (v) document.querySelectorAll(cls).forEach(e => { e.textContent = v; }); };
conectar({
  aoEstado: s => {
    const o = s.opcoes || [];
    lista.desenhar(o, "A próxima seleção de jogos sai em breve.");
    desenharVotos($("secVotos"), $("votos"), s.ultimos, o);
    $("etapas").innerHTML = etapas({ todos: s.biblioteca || [], aqui: 0 });
    trocar(".meta-votos", o[0]?.metaVotos);
    trocar(".custo-voto", s.custo);
    $("atualizado").textContent = atualizadoEm(s.atualizado);
  },
  aoVoto: v => { if ((v.lista || "principal") === "principal") lista.votar(v); }
});
