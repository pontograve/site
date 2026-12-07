/* Ponto Grave · teste de nível (Fase 3, 07/12/2026). 4 perguntas + 1 desafio por faixa: sobe de faixa com 3 de 4 certas E o desafio marcado. */
(() => {
  const f = document.querySelector('.teste-nivel'); if (!f) return;
  const NIVEIS = [['Iniciante', 'iniciante'], ['Intermediário', 'intermediario'], ['Avançado', 'avancado'], ['Profissional', 'profissional']];
  const POR_QUE = ['Comece do começo: são aulas curtas e você passa rápido pelo que já sabe. Cada módulo tem um teste; se acertar, siga em frente.',
    'Você já tem a base. Agora é sair da tônica: ritmo, notas do acorde, pentatônica, blues e estilos.',
    'Você já toca linhas próprias. O próximo passo é condução harmônica, walking, groove de 16ª e modos.',
    'Você já domina o Avançado. Aqui o foco é criar: harmonia de músico, solo, chord melody e arranjo.'];
  f.onsubmit = e => {
    e.preventDefault();
    const qs = [...f.querySelectorAll('.tn-q')];
    if (qs.some(q => !q.querySelector('input:checked'))) { f.querySelector('.tn-aviso').hidden = false; return; }
    const acertos = [0, 0, 0];
    qs.forEach(q => { const v = +q.querySelector('input:checked').value; q.classList.toggle('certa', v === +q.dataset.certa); q.classList.toggle('errada', v !== +q.dataset.certa); if (v === +q.dataset.certa) acertos[+q.dataset.faixa]++; });
    let n = 0;
    while (n < 3 && acertos[n] >= 3 && f.querySelector(`[name="d${n}"]`).checked) n++;
    const [nome, slug] = NIVEIS[n];
    const res = document.querySelector('.tn-res');
    res.hidden = false;
    res.innerHTML = `<div class="tn-caixa"><span class="rot">Seu nível</span><h2>${nome}</h2><p>${POR_QUE[n]}</p>
      <p class="tn-det">Acertos: Iniciante ${acertos[0]}/4 · Intermediário ${acertos[1]}/4 · Avançado ${acertos[2]}/4. As certas estão em verde lá em cima.</p>
      <p><a class="btn btn-ouro tn-ir" href="/aprender/#nivel-${slug}">Começar no ${nome}</a> ${n ? '<a class="btn btn-linha tn-zero" href="/aprender/#nivel-iniciante">Prefiro começar do zero</a>' : ''}</p></div>`;
    res.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.PGP) { PGP.ev('teste_nivel', { sugerido: nome, acertos: acertos.join('-') });
      res.querySelector('.tn-ir').onclick = () => PGP.nivel(nome);
      const z = res.querySelector('.tn-zero'); if (z) z.onclick = () => { PGP.nivel('Iniciante'); PGP.ev('teste_nivel_escolha', { sugerido: nome, escolhido: 'Iniciante' }); }; }
  };
})();
