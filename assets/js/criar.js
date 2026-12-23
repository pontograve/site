/* Ponto Grave · "Monte sua linha" (Fase 5, 07/12/2026). <div class="criar" data-cfg='{"alvo":N,"acordes":[{"nome","t","q","o","3","apx"}]}'>
   O aluno escolhe um jeito por compasso (e a aproximação); a tablatura é montada aqui e vai para a linha N do player
   da mesma página (tab-ouvir.js, cx.pgAtualizar). A escolha fica guardada no navegador. */
/* P5-5 (23/12): data-cfg='{"alvo":N,"compassos":[{"nome":"C","mel":"Mi","op":[["C","A3"],["C/E","D2"]]}]}' = rearmonizar: em cada compasso
   o aluno escolhe a cifra (e a nota do baixo dela); a cifra nova também muda o piano da banda. */
function rearmonizar(el, cfg) {
  const A = cfg.compassos, cx = document.querySelector('.tab-troca'); if (!cx) return;
  const CH = 'pg-rearm:' + location.pathname; let esc = []; try { esc = JSON.parse(localStorage.getItem(CH)) || []; } catch (e) {}
  A.forEach((a, i) => { if (!(esc[i] >= 0 && esc[i] < a.op.length)) esc[i] = 0; });
  el.innerHTML = `<p class="cr-tit">Rearmonize: escolha a cifra de cada compasso</p><div class="cr-grade">${A.map((a, i) => `
    <div class="cr-comp"><strong>${i + 1} · melodia: ${a.mel}</strong><select data-i="${i}" aria-label="Cifra do compasso ${i + 1} (melodia em ${a.mel})">${a.op.map(([n], k) => `<option value="${k}">${n}${k ? '' : ' (original)'}</option>`).join('')}</select></div>`).join('')}</div>
    <p class="cr-dica">A sua versão vai para o botão <strong>Minha versão</strong> do player acima, com o piano na cifra nova.</p>`;
  const montar = () => { let cif = '  ', cont = '  '; const L = { G: 'G|', D: 'D|', A: 'A|', E: 'E|' };
    A.forEach((a, i) => { const [n, nota] = a.op[esc[i]]; cif += n.padEnd(17); cont += '1 e 2 e 3 e 4 e  ';
      Object.keys(L).forEach(c => L[c] += (c === nota[0] ? [0, 1, 2, 3].map(() => nota.slice(1).padEnd(4, '-')).join('') : '-'.repeat(16)) + '|'); });
    return [cif.trimEnd(), cont.trimEnd(), L.G, L.D, L.A, L.E].join('\n'); };
  const bt = cx.querySelector(`.troca-bt[data-i="${cfg.alvo}"]`), sels = [...el.querySelectorAll('select')];
  sels.forEach((s, i) => { s.value = esc[i]; s.onchange = () => { esc[i] = +s.value; localStorage.setItem(CH, JSON.stringify(esc));
    if (cx.pgAtualizar) cx.pgAtualizar(cfg.alvo, montar()); if (bt && !bt.classList.contains('on')) bt.click();
    const av = document.querySelector('.aula-aval[data-aula]'); if (window.PGP && av) PGP.linha(av.dataset.aula, A.map((a, k) => a.op[esc[k]][0]).join(' | '));
    if (window.gtag) gtag('event', 'criar_linha', { pagina: location.pathname, linha: A.map((a, k) => a.op[esc[k]][0]).join(',') }); }; });
  if (cx.pgAtualizar) cx.pgAtualizar(cfg.alvo, montar());
}
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.criar').forEach(el => {
    const cfg = JSON.parse(el.dataset.cfg), A = cfg.acordes || cfg.compassos;
    if (cfg.compassos) return rearmonizar(el, cfg);   // P5-5 (23/12)
    const cx = el.previousElementSibling && el.previousElementSibling.classList.contains('tab-ouvir') ? el.previousElementSibling : document.querySelector('.tab-troca');
    if (!cx) return;
    const JEITOS = { tonica: 'Só a tônica', quinta: 'Tônica e quinta', oitava: 'Tônica e oitava', arpejo: 'Arpejo (1-3-5-3)' };
    const forma = (a, j) => ({ tonica: [a.t, a.t, a.t, a.t], quinta: [a.t, a.t, a.q, a.q], oitava: [a.t, a.t, a.o, a.t], arpejo: [a.t, a['3'], a.q, a['3']] })[j];
    const CH = 'pg-criar:' + location.pathname;
    let esc = []; try { esc = JSON.parse(localStorage.getItem(CH)) || []; } catch (e) {}
    A.forEach((a, i) => esc[i] = esc[i] || { j: i ? 'quinta' : 'tonica', apx: false });
    el.innerHTML = `<p class="cr-tit">Monte a sua linha: escolha um jeito para cada compasso</p><div class="cr-grade">${A.map((a, i) => `
      <div class="cr-comp"><strong>${a.nome}</strong><select data-i="${i}" aria-label="Jeito do compasso ${i + 1} (${a.nome})">${Object.entries(JEITOS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select>
      <label><input type="checkbox" data-i="${i}"> aproximação no fim</label></div>`).join('')}</div>
      <p class="cr-dica">A linha vai para o botão <strong>Minha linha</strong> do player acima. Aperte o play para ouvir com a banda.</p>`;
    const sels = [...el.querySelectorAll('select')], cbs = [...el.querySelectorAll('input')];
    sels.forEach((s, i) => s.value = esc[i].j); cbs.forEach((c, i) => c.checked = esc[i].apx);
    const montar = () => {
      let cif = '  ', cont = '  ';
      const L = { G: 'G|', D: 'D|', A: 'A|', E: 'E|' };
      A.forEach((a, i) => {
        cif += a.nome.padEnd(17); cont += '1 e 2 e 3 e 4 e  ';
        const seg = {}; Object.keys(L).forEach(c => seg[c] = Array(16).fill('-'));
        const notas = forma(a, esc[i].j).map((n, k) => [k * 2, n]);
        if (esc[i].apx) notas.push([7, a.apx]);
        notas.forEach(([s, n]) => [...n.slice(1)].forEach((ch, j) => seg[n[0]][s * 2 + j] = ch));
        Object.keys(L).forEach(c => L[c] += seg[c].join('') + '|');
      });
      return [cif.trimEnd(), cont.trimEnd(), L.G, L.D, L.A, L.E].join('\n');
    };
    const bt = cx.querySelector(`.troca-bt[data-i="${cfg.alvo}"]`);
    const aplicar = (ir) => {
      localStorage.setItem(CH, JSON.stringify(esc));
      if (cx.pgAtualizar) cx.pgAtualizar(cfg.alvo, montar());
      if (ir && bt && !bt.classList.contains('on')) bt.click();
      const av = document.querySelector('.aula-aval[data-aula]');   // P3-3: a linha criada fica gravada na aula
      if (window.PGP && av) PGP.linha(av.dataset.aula, esc.map((e, i) => `${A[i].nome}: ${JEITOS[e.j]}${e.apx ? ' + aproximação' : ''}`).join(' | '));
      if (window.gtag) gtag('event', 'criar_linha', { pagina: location.pathname, linha: esc.map(e => e.j + (e.apx ? '+apx' : '')).join(',') });
    };
    sels.forEach((s, i) => s.onchange = () => { esc[i].j = s.value; aplicar(true); });
    cbs.forEach((c, i) => c.onchange = () => { esc[i].apx = c.checked; aplicar(true); });
    if (cx.pgAtualizar) cx.pgAtualizar(cfg.alvo, montar());
  });
});
