/* Ponto Grave · "Escreva a cifra" (P5-5, 23/12/2026). <div class="cifrar" data-modo="cifra" data-cfg='{"meta":7,"ops":["G","Am"],"partes":[{"nome":"","r":["G","C"]}]}'></div>
   O aluno escolhe um acorde por compasso e confere. Só a primeira conferência conta para o registro da aula; depois ele corrige e pode ver a resposta.
   O site compara a cifra escolhida: ele não ouve o aluno. */
(() => {
  document.querySelectorAll('.cifrar').forEach(cx => {
    const cfg = JSON.parse(cx.dataset.cfg), certo = cfg.partes.flatMap(p => p.r), de = certo.length; let k = 0, vezes = 0;
    cx.innerHTML = `<p class="cr-tit">${cfg.titulo || 'Escreva a cifra: um acorde por compasso'}</p>${cfg.partes.map(p => `${p.nome ? `<p class="cf-parte">${p.nome}</p>` : ''}<div class="cf-grade">${p.r.map((_, i) => { k++; return `<label>${i + 1}<select aria-label="${p.nome ? p.nome + ', ' : ''}compasso ${i + 1}"><option value="">?</option>${cfg.ops.map(o => `<option>${o}</option>`).join('')}</select><small></small></label>`; }).join('')}</div>`).join('')}
      <div class="cf-bts"><button type="button" class="btn btn-ouro cf-ok">Conferir</button><button type="button" class="btn btn-linha cf-ver" hidden>Mostrar a resposta</button></div>
      <p class="cf-msg" role="status">Meta: ${cfg.meta} de ${de} na primeira conferência.</p>`;
    const ls = [...cx.querySelectorAll('label')], ss = ls.map(l => l.querySelector('select')), msg = cx.querySelector('.cf-msg'), ver = cx.querySelector('.cf-ver');
    const limpar = l => { l.className = ''; l.querySelector('small').textContent = ''; };
    ss.forEach((s, i) => s.onchange = () => limpar(ls[i]));
    cx.querySelector('.cf-ok').onclick = () => {
      const vazios = ss.filter(s => !s.value).length; if (vazios) { msg.textContent = `Falta${vazios > 1 ? 'm' : ''} ${vazios} compasso${vazios > 1 ? 's' : ''}. Escreva um palpite em todos antes de conferir.`; return; }
      const ok = ss.map((s, i) => s.value === certo[i]), n = ok.filter(Boolean).length; vezes++;
      ls.forEach((l, i) => { l.className = ok[i] ? 'certa' : 'errada'; l.querySelector('small').textContent = ok[i] ? '✓ certo' : '✗ ouça de novo'; });
      msg.textContent = `${n} de ${de} certos. ${n === de ? 'Cifra completa!' : n >= cfg.meta ? 'Passou da meta. Corrija o que falta.' : 'Ouça de novo só os compassos marcados.'}`;
      if (n < de && vezes > 1) ver.hidden = false;
      if (vezes === 1) { const av = document.querySelector('.aula-aval[data-aula]');
        if (window.PGP && av) { PGP.ouvido(av.dataset.aula, cx.dataset.modo || 'cifra', n, de, cfg.meta, [...document.querySelectorAll('.ouvido, .cifrar')].map(c => c.dataset.modo).concat(cx.dataset.tocar ? ['tocar'] : []), av.dataset.treino ? { ...JSON.parse(av.dataset.treino), perguntas: document.querySelectorAll('.quiz-q').length } : null); document.dispatchEvent(new CustomEvent('pg-progresso')); }
        else if (window.gtag) gtag('event', 'cifra_de_ouvido', { certas: n, de }); } };
    ver.onclick = () => { ss.forEach((s, i) => { s.value = certo[i]; limpar(ls[i]); }); ver.hidden = true; msg.textContent = 'Resposta na tela. Ouça mais uma vez acompanhando com o dedo.'; };
  });
})();
