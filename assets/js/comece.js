/* Ponto Grave · lista da trilha "Comece no baixo". Desde a Fase 1 (07/12/2026) lê o progresso de progresso.js (pg-progresso). */
(() => {
  const tp = document.querySelector('.trilha-progresso');
  if (!tp || !window.PGP) return;
  const total = +tp.dataset.total, itens = [...document.querySelectorAll('.licao-item[data-licao]')];
  let feitas = 0, prox = null;
  itens.forEach(li => {
    const e = PGP.estado(li.dataset.chave), dom = e === 'dominada';
    li.classList.toggle('feita', dom); li.classList.toggle('em-pratica', e === 'em-pratica');
    const a = li.querySelector('a.btn'); if (a && dom) a.innerHTML = 'Rever →'; else if (a && e === 'em-pratica') a.innerHTML = 'Continuar →';
    if (dom) feitas++; else if (!prox) prox = li;
  });
  document.querySelectorAll('.licao-item.teste[data-chave]').forEach(li => { const dom = PGP.estado(li.dataset.chave) === 'dominada'; li.classList.toggle('feita', dom); const a = li.querySelector('a.btn'); if (a && dom) a.innerHTML = 'Feito ✓ · rever'; });
  tp.querySelector('.tp-barra i').style.width = (feitas / total * 100) + '%';
  tp.querySelector('.tp-txt').innerHTML = !feitas ? 'Comece pela lição 1. No fim de cada uma, responda as perguntas e registre como foi.'
    : feitas === total ? `<strong>Trilha completa!</strong> Você dominou as ${total} lições. 🎉`
    : `<strong>${feitas} de ${total}</strong> lições dominadas. Próxima: <a href="${prox.querySelector('a').getAttribute('href')}">lição ${prox.dataset.licao}</a>.`;
})();
// 03/12: medição dos convites da trilha (Mapa, livro, ouvir com 5 notas, guia da pentatônica)
document.addEventListener('click', e => {
  const a = e.target.closest('[data-ev]'); if (!a || !window.gtag) return;
  gtag('event', a.dataset.ev, { licao: +(a.dataset.licao || (location.pathname.match(/licao-(\d+)/) || [])[1] || 0) });
});
