// Manda o placar para fora do PC, de onde o site público lê ao vivo. O PC continua sendo quem conta os votos.
// Destino: o arquivo api/placar.php do site (lives.temeron.com.br), com a chave secreta no cabeçalho X-Chave
export function criarPublicador(getConfig) {
  const status = { ativo: false, ok: false, erro: null, ultimoEnvio: null };
  const pendentes = new Map(); // id da linha -> dados
  let timer = null, enviando = false;
  const configurado = cfg => !!(cfg?.url && cfg?.chave);

  async function mandar(cfg, linhas) {
    const r = await fetch(cfg.url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Chave": cfg.chave },
      body: JSON.stringify({ linhas })
    });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erro || `Hostinger respondeu ${r.status}`);
  }

  async function enviar() {
    timer = null;
    const cfg = getConfig();
    if (!configurado(cfg) || !pendentes.size) return;
    if (enviando) { timer = setTimeout(enviar, 300); return; }
    enviando = true;
    const linhas = [...pendentes].map(([id, dados]) => ({ id, dados, atualizado: new Date().toISOString() }));
    pendentes.clear();
    try {
      await mandar(cfg, linhas);
      Object.assign(status, { ok: true, erro: null, ultimoEnvio: Date.now() });
    } catch (e) {
      // sem internet: guarda de novo e tenta daqui a pouco (o mais novo de cada linha vale)
      linhas.forEach(l => { if (!pendentes.has(l.id)) pendentes.set(l.id, l.dados); });
      Object.assign(status, { ok: false, erro: e.message });
      timer = setTimeout(enviar, 5000);
    } finally {
      enviando = false;
    }
  }

  // junta atualizações seguidas e manda no máximo uma vez a cada 0,7 s
  function publicar(id, dados) {
    status.ativo = configurado(getConfig());
    if (!status.ativo) return;
    pendentes.set(id, dados);
    if (!timer) timer = setTimeout(enviar, 700);
  }

  return { publicar, status: () => ({ ...status, ativo: configurado(getConfig()) }) };
}
