/* Ponto Grave · progresso da trilha do blog (Intermediário e Avançado), 07/12/2026. Guarda no navegador os artigos marcados como feitos. */
(() => {
  const CH = 'pg-blog-feito';
  const ler = () => { try { return JSON.parse(localStorage.getItem(CH)) || []; } catch (e) { return []; } };
  const gravar = l => { try { localStorage.setItem(CH, JSON.stringify(l)); } catch (e) {} };
  // fim do artigo
  const bt = document.querySelector('.blog-ok');
  if (bt && !bt.dataset.pronto) {
    bt.dataset.pronto = 1;
    const sl = bt.dataset.slug, n = +bt.dataset.passo, total = +bt.dataset.total, msg = bt.parentNode.querySelector('.licao-ok-msg');
    const mostrar = () => {
      const ok = ler().includes(sl);
      bt.classList.toggle('feita', ok);
      bt.textContent = ok ? `✓ Passo ${n} feito (toque para desmarcar)` : `✓ Feito: marcar o passo ${n} de ${total}`;
      msg.hidden = !ok;
      if (ok) msg.innerHTML = n === total ? `<strong>Último passo do nível ${bt.dataset.nivel}!</strong> 🎉` : `Muito bem! Siga para o passo ${n + 1}, logo abaixo.`;
    };
    bt.onclick = () => {
      let f = ler(); f = f.includes(sl) ? f.filter(x => x !== sl) : [...f, sl]; gravar(f); mostrar();
      if (f.includes(sl) && window.gtag) gtag('event', 'passo_feito', { artigo: sl, nivel: bt.dataset.nivel, passo: n });
    };
    mostrar();
  }
  // página do nível
  const tp = document.querySelector('.blog-progresso');
  if (tp && !tp.dataset.pronto) {
    tp.dataset.pronto = 1;
    const f = ler(), itens = [...document.querySelectorAll('.pb-trilha li[data-slug]')], total = itens.length;
    let feitos = 0, prox = null;
    itens.forEach(li => {
      const ok = f.includes(li.dataset.slug); li.classList.toggle('feita', ok);
      if (ok) feitos++; else if (!prox) prox = li;
    });
    tp.querySelector('.tp-barra i').style.width = (feitos / total * 100) + '%';
    if (!feitos) return;
    if (prox) prox.classList.add('agora');
    tp.querySelector('.tp-txt').innerHTML = !prox ? `<strong>Trilha completa!</strong> Você fez os ${total} passos. 🎉`
      : `<strong>${feitos} de ${total}</strong> passos feitos. Você está no <a href="${prox.querySelector('a').getAttribute('href')}">passo ${prox.dataset.passo}: ${prox.querySelector('b[title]').textContent}</a>.`;
  }
})();
