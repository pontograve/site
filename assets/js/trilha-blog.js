/* Ponto Grave · progresso da trilha do blog (Intermediário e Avançado). Desde a Fase 1 (07/12/2026) usa progresso.js (pg-progresso). */
(() => {
  if (!window.PGP) return;
  // fim do artigo
  const bt = document.querySelector('.blog-ok');
  if (bt && !bt.dataset.pronto) {
    bt.dataset.pronto = 1;
    const sl = bt.dataset.slug, n = +bt.dataset.passo, total = +bt.dataset.total, msg = bt.parentNode.querySelector('.licao-ok-msg');
    PGP.ev('aula_aberta', { aula: sl, comp: bt.dataset.comp || '', nivel: bt.dataset.nivel }); PGP.dia();
    const mostrar = () => {
      const ok = PGP.estado(sl) === 'dominada';
      bt.classList.toggle('feita', ok);
      bt.textContent = ok ? `✓ Passo ${n} feito (toque para desmarcar)` : `✓ Feito: marcar o passo ${n} de ${total}`;
      msg.hidden = !ok;
      if (ok) msg.innerHTML = n === total ? `<strong>Último passo do nível ${bt.dataset.nivel}!</strong> 🎉` : `Muito bem! Siga para o passo ${n + 1}, logo abaixo.`;
    };
    bt.onclick = () => {
      if (PGP.estado(sl) === 'dominada') PGP.apagar(sl);
      else { PGP.atualizar(sl, { estado: 'dominada', comp: bt.dataset.comp || '' }); PGP.ev('passo_feito', { artigo: sl, nivel: bt.dataset.nivel, passo: n }); PGP.ev('competencia_dominada', { aula: sl, comp: bt.dataset.comp || '', nivel: bt.dataset.nivel, bpm: 0 }); }
      mostrar();
    };
    mostrar();
  }
  // página do nível
  const tp = document.querySelector('.blog-progresso');
  if (tp && !tp.dataset.pronto) {
    tp.dataset.pronto = 1;
    const itens = [...document.querySelectorAll('.pb-trilha li[data-slug]')], total = itens.length;
    let feitos = 0, prox = null;
    itens.forEach(li => {
      const ok = PGP.estado(li.dataset.slug) === 'dominada'; li.classList.toggle('feita', ok);
      if (ok) feitos++; else if (!prox) prox = li;
    });
    tp.querySelector('.tp-barra i').style.width = (feitos / total * 100) + '%';
    if (!feitos) return;
    if (prox) prox.classList.add('agora');
    tp.querySelector('.tp-txt').innerHTML = !prox ? `<strong>Trilha completa!</strong> Você fez os ${total} passos. 🎉`
      : `<strong>${feitos} de ${total}</strong> passos feitos. Você está no <a href="${prox.querySelector('a').getAttribute('href')}">passo ${prox.dataset.passo}: ${prox.querySelector('b[title]').textContent}</a>.`;
  }
})();
