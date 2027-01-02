/* Idioma do site: português ou inglês, pelo botão do topo. Um arquivo, vale para o site inteiro (menos o telão).
   Guarda a escolha no navegador. Um link com ?lang=en já abre em inglês (o endereço /en/parcerias, por exemplo, leva para /parcerias?lang=en).
   O desenho não muda: js/traduzir.js troca só os textos, e quem lê em português não baixa nada a mais.
   Coloque <script src="/js/idioma.js"></script> no <head>, logo depois do tema. */
(function () {
  var CHAVE = 'ric-idioma', pedido = new URLSearchParams(location.search).get('lang'), salvo = null;
  if (pedido !== 'en' && pedido !== 'pt') pedido = null;
  try { if (pedido) localStorage.setItem(CHAVE, pedido); salvo = localStorage.getItem(CHAVE); } catch (e) {}
  var atual = (pedido || salvo) === 'en' ? 'en' : 'pt', raiz = document.documentElement;
  window.Idioma = {
    atual: atual,
    usar: function (novo) {
      try { localStorage.setItem(CHAVE, novo); } catch (e) {}
      var u = new URL(location.href);
      u.searchParams.delete('lang');
      if (u.href === location.href) location.reload(); else location.replace(u.href);
    }
  };
  if (atual !== 'en') return;
  raiz.lang = 'en';
  raiz.classList.add('traduzindo'); // a página aparece quando os textos já estão em inglês
  setTimeout(function () { raiz.classList.remove('traduzindo'); }, 2500);
  var s = document.createElement('script');
  s.type = 'module';
  s.src = '/js/traduzir.js';
  document.head.appendChild(s);
})();
