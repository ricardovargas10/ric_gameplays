// Regras das versões do site, separadas para poder testar (node testes/versao.mjs).
// Número: MAJOR.MINOR.PATCH, só Release. As notas moram no CHANGELOG.md.
export const VALIDA = /^\d+\.\d+\.\d+$/;

export function compara(a, b) {
  const x = a.split(".").map(Number), y = b.split(".").map(Number);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}
/* versões do CHANGELOG, da mais nova para a mais antiga: [{ versao, data, notas }] */
export function versoesDoHistorico(md) {
  const partes = md.replace(/\r\n/g, "\n").split(/^## \[/m).slice(1);
  return partes.map(p => {
    const m = p.match(/^([^\]]+)\](?: - (\d{4}-\d\d-\d\d))?[^\n]*\n([\s\S]*)$/);
    return m && VALIDA.test(m[1]) ? { versao: m[1], data: m[2] || null, notas: m[3].trim() } : null;
  }).filter(Boolean);
}
/* confere se dá para lançar; devolve a lista de problemas (vazia = pode) */
export function problemas({ versao, historico, tags }) {
  const erros = [];
  if (!VALIDA.test(versao)) return [`"${versao}" não é um número de versão (use 1.2.3)`];
  const entrada = historico.find(v => v.versao === versao);
  if (!entrada) erros.push(`falta a versão ${versao} no CHANGELOG.md`);
  else {
    if (!entrada.data) erros.push(`falta a data da versão ${versao} no CHANGELOG.md`);
    if (!entrada.notas) erros.push(`a versão ${versao} está sem notas no CHANGELOG.md`);
    if (historico[0].versao !== versao) erros.push(`a versão mais nova do CHANGELOG.md é a ${historico[0].versao}`);
  }
  const lancadas = tags.map(t => t.replace(/^v/, "")).filter(t => VALIDA.test(t)).sort(compara);
  if (lancadas.includes(versao)) erros.push(`a versão ${versao} já foi lançada`);
  else if (lancadas.length && compara(versao, lancadas.at(-1)) < 0) erros.push(`a ${versao} é menor que a última lançada (${lancadas.at(-1)})`);
  return erros;
}
