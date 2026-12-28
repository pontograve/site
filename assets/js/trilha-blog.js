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
      const e = PGP.estado(sl), ok = e === 'dominada' || e === 'concluida';   // 09/12: "Feito" = concluída; dominada vem do quiz + registro
      bt.classList.toggle('feita', ok);
      bt.textContent = e === 'dominada' ? `✓ Passo ${n}: aula dominada` : ok ? `✓ Passo ${n} feito (toque para desmarcar)` : `✓ Feito: marcar o passo ${n} de ${total}`;
      msg.hidden = !ok;
      if (ok) msg.innerHTML = n === total ? `<strong>Último passo do nível ${bt.dataset.nivel}!</strong> 🎉` : `Muito bem! Siga para o passo ${n + 1}, logo abaixo.`;
    };
    // Lote C (28/12): "Feito" (concluída) pede as perguntas da aula respondidas. Quem já tinha marcado continua como estava.
    const faltam = () => { const a = PGP.aula(sl), n = document.querySelectorAll('.aula-aval .quiz-q').length; return Array.from({ length: n }, (_, i) => (a.quiz || [])[i] || (a.erros || {})[i]).filter(x => !x).length; };
    bt.onclick = () => {
      const e = PGP.estado(sl);
      if (e === 'dominada') return;
      const f = e === 'concluida' ? 0 : faltam();
      if (f) { msg.hidden = false; msg.innerHTML = `Antes de marcar, <a href="#perguntas-aula">responda ${f === 1 ? 'a pergunta que falta' : `as ${f} perguntas que faltam`}</a>. Leva um minuto.`; return; }
      if (e === 'concluida') PGP.atualizar(sl, { estado: 'em-pratica' });
      else { PGP.atualizar(sl, { estado: 'concluida', comp: bt.dataset.comp || '' }); PGP.ev('passo_feito', { artigo: sl, nivel: bt.dataset.nivel, passo: n }); }
      mostrar();
    };
    document.addEventListener('pg-progresso', mostrar);   // 09/12: o quiz da aula pode marcar "dominada"
    const qz = document.querySelector('.aula-aval .aula-quiz'); if (qz) qz.id = 'perguntas-aula';
    mostrar();
  }
  // página do nível
  const tp = document.querySelector('.blog-progresso');
  if (tp && !tp.dataset.pronto) {
    tp.dataset.pronto = 1;
    const itens = [...document.querySelectorAll('.pb-trilha li[data-slug]')], total = itens.length;
    let feitos = 0, prox = null;
    itens.forEach(li => {
      const e = PGP.estado(li.dataset.slug), ok = e === 'dominada' || e === 'concluida'; li.classList.toggle('feita', ok);
      if (ok) feitos++; else if (!prox) prox = li;
    });
    tp.querySelector('.tp-barra i').style.width = (feitos / total * 100) + '%';
    if (!feitos) return;
    if (prox) prox.classList.add('agora');
    tp.querySelector('.tp-txt').innerHTML = !prox ? `<strong>Trilha completa!</strong> Você fez os ${total} passos. 🎉`
      : `<strong>${feitos} de ${total}</strong> passos feitos. Você está no <a href="${prox.querySelector('a').getAttribute('href')}">passo ${prox.dataset.passo}: ${prox.querySelector('b[title]').textContent}</a>.`;
  }
})();
