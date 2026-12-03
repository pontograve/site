/* Ponto Grave · progresso da trilha "Comece no baixo" (03/12/2026). Guarda no navegador as lições marcadas como feitas. */
(() => {
  const CH = 'pg-comece';
  const ler = () => { try { return JSON.parse(localStorage.getItem(CH)) || []; } catch (e) { return []; } };
  const gravar = l => { try { localStorage.setItem(CH, JSON.stringify(l)); } catch (e) {} };
  // página da lição
  const bt = document.querySelector('.licao-ok');
  if (bt) {
    const n = +bt.dataset.licao, total = +bt.dataset.total, msg = document.querySelector('.licao-ok-msg');
    const mostrar = () => {
      const feitas = ler(), ok = feitas.includes(n);
      bt.classList.toggle('feita', ok);
      bt.textContent = ok ? `✓ Lição ${n} feita (toque para desmarcar)` : `✓ Consegui! Marcar a lição ${n} como feita`;
      msg.hidden = !ok;
      if (ok) msg.innerHTML = n === total
        ? '<strong>Você tocou a sua primeira música do começo ao fim.</strong> Agora você é baixista! 🎉 O próximo passo é sair da tônica com a pentatônica, logo abaixo.'
        : `Muito bem! Você já fez <strong>${feitas.length} de ${total}</strong> lições. Quando quiser, siga para a próxima.`;
    };
    bt.onclick = () => {
      let f = ler(); f = f.includes(n) ? f.filter(x => x !== n) : [...f, n]; gravar(f); mostrar();
      if (f.includes(n) && window.gtag) gtag('event', 'licao_feita', { licao: n });
    };
    mostrar();
  }
  // lista da trilha
  const tp = document.querySelector('.trilha-progresso');
  if (tp) {
    const f = ler(), total = +tp.dataset.total;
    document.querySelectorAll('.licao-item[data-licao]').forEach(li => {
      const feita = f.includes(+li.dataset.licao); li.classList.toggle('feita', feita);
      const a = li.querySelector('a.btn'); if (a && feita) a.innerHTML = 'Rever →';
    });
    tp.querySelector('.tp-barra i').style.width = (f.length / total * 100) + '%';
    const prox = [...Array(total).keys()].map(i => i + 1).find(i => !f.includes(i));
    tp.querySelector('.tp-txt').innerHTML = !f.length ? 'Comece pela lição 1. Ao terminar cada uma, marque "Consegui".'
      : f.length === total ? '<strong>Trilha completa!</strong> Você fez as 10 lições. 🎉'
      : `<strong>${f.length} de ${total}</strong> lições feitas. Próxima: <a href="/comece/licao-${prox}/">lição ${prox}</a>.`;
  }
})();
// 03/12: medição dos convites da trilha (Mapa, livro, ouvir com 5 notas, guia da pentatônica)
document.addEventListener('click', e => {
  const a = e.target.closest('[data-ev]'); if (!a || !window.gtag) return;
  gtag('event', a.dataset.ev, { licao: +(a.dataset.licao || (location.pathname.match(/licao-(\d+)/) || [])[1] || 0) });
});
