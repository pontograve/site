/* Ponto Grave · teste de nível POR ASSUNTO (P3-2, 11/12/2026; antes: 12 perguntas por faixa, Fase 3).
   7 assuntos × 3 faixas (lote C, 28/12: 2 perguntas por faixa em braço, harmonia e ritmo; ouvido com som). Um assunto passa a faixa com todas as perguntas dela certas e, onde houver, o "consigo tocar" marcado; o nível do assunto
   é o número de faixas seguidas que passou (0 = Iniciante … 3 = Profissional). Entrada = o menor nível entre braço, harmonia e ritmo.
   Aulas abaixo da entrada: assunto que passou daquele nível → "concluída por diagnóstico"; assunto que não passou → "revise antes".
   Aulas sem assunto testado (repertório, estilos) abaixo da entrada também ficam concluídas por diagnóstico. */
(() => {
  const NIVEIS = [['Iniciante', 'iniciante'], ['Intermediário', 'intermediario'], ['Avançado', 'avancado'], ['Profissional', 'profissional']];
  // acertos: { DOM: [faixa0, faixa1, faixa2] (true/false) }; aulas: [{ k, id, n }]
  const calcular = (acertos, aulas, dominios) => {
    const dom = {}; Object.keys(dominios).forEach(d => { let n = 0; while (n < 3 && (acertos[d] || [])[n]) n++; dom[d] = n; });
    const entrada = Math.min(dom.BRA, dom.HAR, dom.RIT), pular = [], revise = [];
    aulas.forEach(a => { if (a.n >= entrada) return; const d = (a.id || '').split('-')[0];
      if (d in dominios && a.n >= dom[d]) revise.push(a.k); else pular.push(a.k); });
    return { dom, entrada, pular, revise };
  };
  window.PGDiag = { calcular };
  const f = typeof document !== 'undefined' && document.querySelector('.teste-nivel'); if (!f) return;
  const AULAS = JSON.parse(f.dataset.aulas), DOM = JSON.parse(f.dataset.dominios);
  f.querySelectorAll('.tn-som').forEach(b => b.onclick = async () => { b.disabled = true; try { await window.PGOuvido.tocar(JSON.parse(b.dataset.som)); b.textContent = '↻ Ouvir de novo'; } catch (e) { b.textContent = 'O som não carregou. Tentar de novo'; } b.disabled = false; });
  f.onsubmit = e => {
    e.preventDefault();
    const qs = [...f.querySelectorAll('.tn-q')];
    if (qs.some(q => !q.querySelector('input[type=radio]:checked'))) { f.querySelector('.tn-aviso').hidden = false; return; }
    const acertos = {};
    qs.forEach(q => { const v = +q.querySelector('input[type=radio]:checked').value, certo = v === +q.dataset.certa, t = q.querySelector('.tn-toco input');
      q.classList.toggle('certa', certo); q.classList.toggle('errada', !certo);
      const ac = acertos[q.dataset.dom] = acertos[q.dataset.dom] || [], fx = +q.dataset.faixa; ac[fx] = ac[fx] !== false && certo && (!t || t.checked); });
    const r = calcular(acertos, AULAS, DOM), [nome, slug] = NIVEIS[r.entrada], tit = k => AULAS.find(a => a.k === k);
    const res = document.querySelector('.tn-res'); res.hidden = false;
    const linhas = Object.keys(DOM).map(d => `<tr><th>${DOM[d]}</th><td>${NIVEIS[r.dom[d]][0]}</td><td>${r.dom[d] < r.entrada ? '<b class="tn-rev">revise antes</b>' : r.dom[d] > r.entrada ? 'acima da entrada' : 'ok'}</td></tr>`).join('');
    res.innerHTML = `<div class="tn-caixa"><span class="rot">Você entra no</span><h2>${nome}</h2>
      <p>O nível de entrada é o menor entre <b>braço</b>, <b>harmonia</b> e <b>ritmo</b>. Os outros assuntos não te seguram: o que estiver abaixo vira "revise antes".</p>
      <table class="tn-tab"><thead><tr><th>Assunto</th><th>Seu nível</th><th></th></tr></thead><tbody>${linhas}</tbody></table>
      ${r.revise.length ? `<p><b>Revise antes (${r.revise.length} ${r.revise.length === 1 ? 'aula' : 'aulas'}):</b> ${r.revise.slice(0, 8).map(k => `<a href="${tit(k).u}">${tit(k).t}</a>`).join(' · ')}${r.revise.length > 8 ? ' e outras, marcadas na trilha' : ''}.</p>` : ''}
      ${r.pular.length ? `<p>${r.pular.length} ${r.pular.length === 1 ? 'aula fica marcada' : 'aulas ficam marcadas'} como <b>concluída por diagnóstico</b>: não são "dominadas", voltam para uma revisão rápida daqui a uma semana e você pode fazer o quiz delas quando quiser.</p>` : ''}
      <p><a class="btn btn-ouro tn-ir" href="/aprender/#nivel-${slug}">Começar no ${nome}</a> ${r.entrada ? '<a class="btn btn-linha tn-zero" href="/aprender/#nivel-iniciante">Prefiro começar do zero</a>' : ''}</p></div>`;
    res.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.PGP) { PGP.ev('teste_nivel', { sugerido: nome, dominios: Object.keys(DOM).map(d => d + r.dom[d]).join(' ') });
      res.querySelector('.tn-ir').onclick = () => { PGP.nivel(nome); PGP.diagnosticar(r); };
      const z = res.querySelector('.tn-zero'); if (z) z.onclick = () => { PGP.nivel('Iniciante'); PGP.diagnosticar({ dom: r.dom, entrada: 0, pular: [], revise: [] }); PGP.ev('teste_nivel_escolha', { sugerido: nome, escolhido: 'Iniciante' }); }; }
  };
})();
