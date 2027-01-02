// O que o site diz sobre cada jogo. O texto principal fala do Ric jogando e convida a assistir;
// HISTORIAS traz um resumo do jogo. Jogo novo sem resumo aqui usa a sinopse do Notion ou da Steam.
import { slug } from "./componentes.js";
import { lugarNaFila } from "./util.js";

const HISTORIAS = {
  "horizon-forbidden-west": "Aloy viaja até o Oeste Proibido para descobrir a origem de uma praga que ameaça a vida na Terra. No caminho, enfrenta máquinas gigantes e tribos em guerra.",
  "horizon-zero-dawn": "Em um futuro dominado por máquinas, Aloy investiga o próprio passado e descobre o que aconteceu com a humanidade.",
  "little-nightmares-ii": "Mono e Six atravessam uma cidade distorcida por um sinal de TV, resolvendo quebra-cabeças e fugindo das criaturas que moram nela.",
  "red-dead-redemption-2": "No fim do Velho Oeste, a lei cerca a gangue Van der Linde. Arthur Morgan precisa escolher entre a lealdade ao grupo e a própria consciência.",
  "death-stranding-2": "Sam Porter Bridges volta à estrada para reconectar pessoas isoladas em um mundo tomado por criaturas sobrenaturais.",
  "pragmata": "Hugh e a androide Diana tentam escapar de uma estação na Lua controlada por uma inteligência artificial.",
  "gta-v": "Michael, Franklin e Trevor planejam grandes assaltos em Los Santos enquanto tentam escapar dos próprios problemas.",
  "roblox": "Uma plataforma com milhões de jogos criados pela comunidade, de corridas e desafios de pulo a terror.",
  "peak": "Um grupo de escoteiros perdidos precisa escalar a montanha de uma ilha para ser resgatado. Qualquer erro na subida pode derrubar todo mundo.",
  "r-e-p-o": "Terror cooperativo em que a equipe carrega objetos valiosos sem quebrar nada e sem chamar a atenção dos monstros.",
  "green-hell": "Sobrevivência na Floresta Amazônica: encontrar comida, montar abrigo e tratar os ferimentos para continuar vivo.",
  "assassin-s-creed-black-flag": "Edward Kenway comanda um navio pelo Caribe e acaba no meio da guerra entre Assassinos e Templários.",
  "cyberpunk": "Em Night City, V passa a dividir a mente com Johnny Silverhand, um roqueiro morto há décadas, e corre contra o tempo para continuar vivo.",
  "resident-evil-resistance": "Quatro sobreviventes tentam escapar de um experimento enquanto outro jogador controla as armadilhas e os monstros.",
  "resident-evil-3": "Jill Valentine tenta fugir de Raccoon City no meio de um surto de zumbis, perseguida pelo Nemesis.",
  "resident-evil-4": "Leon S. Kennedy viaja até uma vila isolada na Europa para resgatar a filha do presidente dos Estados Unidos e encontra os moradores infectados.",
  "the-witcher-3": "Geralt de Rívia procura Ciri, sua filha adotiva, antes que a Caçada Selvagem a encontre.",
  "the-witcher-2": "Acusado de matar um rei, Geralt de Rívia persegue o verdadeiro assassino no meio de uma disputa entre reinos.",
  "the-witcher-1": "Sem memória, Geralt de Rívia persegue quem roubou os segredos dos bruxos e volta a caçar monstros por contrato.",
  "level-devil": "Um jogo de plataforma que engana o jogador o tempo todo: o chão some, os espinhos andam e a porta foge.",
  "stray": "Um gato de rua se perde da família e atravessa uma cidade habitada por robôs para voltar à superfície.",
  "recur": "Em um mundo à beira do fim, é preciso controlar o tempo para resolver quebra-cabeças e seguir em frente.",
  "eafc": "Futebol com clubes, seleções e campeonatos oficiais, em partidas solo ou contra outros jogadores.",
  "valorant": "Tiro tático em equipes de cinco. Cada agente tem habilidades próprias, e cada rodada pede mira e estratégia.",
  "hytale": "Aventura em um mundo de blocos, com masmorras, criaturas, construção e servidores criados pela comunidade.",
  "the-last-of-us-part-ii": "Ellie parte em uma busca por vingança que a coloca no caminho de Abby.",
  "the-last-of-us-part-i": "Vinte anos depois de um surto que destruiu as cidades, Joel precisa levar Ellie para o outro lado dos Estados Unidos."
};
export const historia = j => HISTORIAS[slug(j.nome)] || j.sinopse || "";

const eps = n => (n === 1 ? "ao vídeo" : `aos ${n} episódios`);
/* situação do jogo no canal: etiqueta curta e o convite para assistir */
export function situacao(j, p, todos = []) {
  const nome = String(j.nome).replace(/:\s+/g, " ").replace(/\s+-\s+/g, " "), n = p?.quantos || 0;
  const video = n ? ` Assista ${eps(n)} no YouTube e acompanhe os próximos ao vivo, às 19h.` : " Acompanhe ao vivo na Twitch, às 19h.";
  if (j.frequencia === "Frequente") return ["Toda semana nas lives", `O Ric joga ${nome} toda semana.${video}`];
  if (j.frequencia === "De vez em quando") return ["De vez em quando nas lives", `O Ric joga ${nome} de vez em quando nas lives.${n ? ` Assista ${eps(n)} no YouTube e apareça na próxima live.` : " Siga na Twitch para não perder a próxima."}`];
  if (j.status === "Jogando") return ["Jogando agora", `O Ric está jogando ${nome} nas lives.${video}`];
  if (j.status === "Feito") return ["Já jogado no canal", `O Ric já jogou ${nome} nas lives. ${n ? `Assista ${eps(n)} no YouTube.` : "Siga na Twitch para acompanhar as próximas lives."}`];
  if (j.status === "Zerado") return ["Zerado no canal", `O Ric zerou ${nome}. ${n ? `Assista à campanha completa em ${n} ${n === 1 ? "vídeo" : "episódios"} no YouTube.` : "Siga na Twitch para acompanhar as próximas campanhas."}`];
  if (j.ordemMeta != null) return ["Escolhido pela comunidade", `A comunidade escolheu ${nome}, e ele é o ${lugarNaFila(j, todos) || 1}º da fila. Siga na Twitch para acompanhar a estreia.`];
  if (j.opcao) return ["Na votação", `Quer ver o Ric jogando ${nome}? Acumule pontos assistindo às lives na Twitch e vote neste jogo.`];
  if (j.status === "Pausado") return ["Em pausa", `O Ric começou ${nome} e pausou a campanha. ${n ? `Assista ${eps(n)} no YouTube e peça a volta no Discord.` : "Peça a volta no Discord."}`];
  return ["Na lista do canal", `Quer ver o Ric jogando ${nome}? Peça no Discord para ele entrar na próxima votação.`];
}
/* etiqueta curta para a lista de todos os jogos: [texto, classe do ponto] */
export function estado(j) {
  if (j.status === "Jogando" && !j.frequente) return ["Jogando agora", "on"];
  if (j.frequencia === "Frequente") return ["Toda semana", "on"];
  if (j.frequencia === "De vez em quando") return ["De vez em quando", "on"];
  if (j.status === "Zerado") return ["Zerado", "feito"];
  if (j.status === "Feito") return ["Já jogado", "feito"];
  if (j.ordemMeta != null) return ["Na fila das lives", "on"];
  if (j.opcao) return ["Na votação", "on"];
  if (j.status === "Pausado") return ["Em pausa", ""];
  return ["Ainda não jogado", ""];
}
