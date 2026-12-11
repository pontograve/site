/* Ponto Grave · página /aprender/ (Fase 3, 07/12/2026): progresso por nível, próxima aula, sequência de dias e treino do dia. Lê o pg-progresso (progresso.js). */
(() => {
  if (!window.PGP) return;
  const niveis = [...document.querySelectorAll('.apr-nivel')];
  const nomeNv = PGP.nivel();
  const hoje = new Date(), iso = d => d.toISOString().slice(0, 10);
  // marca aulas feitas e calcula o progresso de cada nível
  const info = niveis.map(sec => {
    // P1-2 (10/12): especializações (.apr-esp) mostram o estado mas não contam para o nível nem viram "próxima aula"
    sec.querySelectorAll('.apr-esp li[data-chave]').forEach(li => { const e = PGP.estado(li.dataset.chave); li.classList.toggle('feita', e === 'dominada'); li.classList.toggle('pratica', ['em-pratica', 'concluida'].includes(e)); });
    const itens = [...sec.querySelectorAll('li[data-chave]')].filter(li => !li.closest('.apr-esp'));
    let feitas = 0, prox = null;
    itens.forEach(li => { const ok = PGP.estado(li.dataset.chave) === 'dominada', pr = ['em-pratica', 'concluida'].includes(PGP.estado(li.dataset.chave));
      li.classList.toggle('feita', ok); li.classList.toggle('pratica', pr);
      if (ok) feitas++; else if (!prox) prox = li; });
    sec.querySelector('.apr-barra i').style.width = (itens.length ? feitas / itens.length * 100 : 0) + '%';
    sec.querySelector('.apr-nv-txt').textContent = feitas ? `${feitas} de ${itens.length} feitas.` : '';
    if (prox) prox.classList.add('agora');
    return { sec, nome: sec.dataset.nivel, feitas, total: itens.length, prox };
  });
  // P3-2 (11/12): "revise antes" (assunto abaixo do nível de entrada) e "concluída por diagnóstico" (check claro)
  const diag = PGP.diagnostico(), revise = (diag.revise || []).filter(k => PGP.estado(k) !== 'dominada');
  document.querySelectorAll('li[data-chave]').forEach(li => { const a = PGP.aula(li.dataset.chave);
    li.classList.toggle('diag', a.estado === 'concluida' && a.via === 'diagnostico'); li.classList.toggle('revise', revise.includes(li.dataset.chave)); });
  // nível atual: o do teste; senão o primeiro nível com alguma aula por fazer depois do último em que o aluno começou
  let atual = info.find(x => x.nome === nomeNv);
  if (!atual) { const comecou = [...info].reverse().find(x => x.feitas); atual = comecou && comecou.prox ? comecou : info.find(x => x.prox) || info[0]; }
  if (atual && atual.feitas === atual.total) atual = info.find(x => x.prox) || atual;
  const onde = document.querySelector('.apr-onde');
  if (nomeNv || info.some(x => x.feitas)) {
    onde.querySelector('.apr-nv-nome').textContent = atual.nome;
    onde.querySelector('.apr-nv-dica').innerHTML = nomeNv ? `Pelo seu teste de nível. <a href="/aprender/teste/">Refazer o teste</a>` : `Pelas aulas que você já fez. <a href="/aprender/teste/">Fazer o teste de nível</a>`;
    atual.sec.classList.add('atual');
  }
  const rv = revise.map(k => document.querySelector(`li[data-chave="${CSS.escape(k)}"]`)).find(Boolean);
  if (rv) rv.classList.add('agora');
  const p = rv || (atual && atual.prox);
  if (p) { const a = p.querySelector('a');
    document.querySelector('.apr-prox strong').innerHTML = `<a href="${a.getAttribute('href')}">${a.textContent}</a>`;
    document.querySelector('.apr-prox p').textContent = `${rv ? 'Revise antes · ' : ''}Nível ${p.closest('.apr-nivel').dataset.nivel} · ${p.closest('.apr-mod').querySelector('h3').textContent.trim()}`;
    document.querySelector('.tr-aula').innerHTML = `<a href="${a.getAttribute('href')}">${a.textContent}</a>`;
  } else if (atual) {
    document.querySelector('.apr-prox strong').textContent = 'Você fez todas as aulas prontas!';
    document.querySelector('.apr-prox p').textContent = 'Novas aulas entram toda semana.';
    document.querySelector('.tr-aula').textContent = 'repita a aula que achou mais difícil, 5 BPM mais rápido.';
  }
  // sequência de dias: dias seguidos até hoje (ou até ontem, se ainda não estudou hoje)
  const dias = new Set(PGP.dias());
  let seq = 0, d = new Date(hoje);
  if (!dias.has(iso(d))) d.setDate(d.getDate() - 1);
  while (dias.has(iso(d))) { seq++; d.setDate(d.getDate() - 1); }
  document.querySelector('.apr-dias strong').innerHTML = `<b class="apr-seq">${seq}</b> ${seq === 1 ? 'dia seguido' : 'dias seguidos'}`;
  document.querySelector('.apr-seq-txt').textContent = !seq ? 'Abra uma aula hoje para começar a contar.' : dias.has(iso(hoje)) ? 'Você já estudou hoje. Volte amanhã!' : 'Abra uma aula hoje para não perder a sequência.';
  // treino do dia: aquecimento que muda com a data + revisão da aula dominada há mais tempo
  const tr = document.querySelector('.apr-treino'), aq = JSON.parse(tr.dataset.aquec);
  const dn = Math.floor((hoje - new Date(hoje.getFullYear(), 0, 0)) / 864e5);
  tr.querySelector('.tr-aquec').textContent = aq[dn % aq.length];
  const todas = PGP.todas(), titulo = k => document.querySelector(`li[data-chave="${CSS.escape(k)}"] a`);
  // P3-1 (11/12): ordem do treino = revisões vencidas (até 3) → aula em prática → aula nova
  const revs = PGP.revisoesHoje().filter(titulo);
  tr.querySelector('.tr-rev').innerHTML = revs.length ? `${revs.length === 1 ? 'revise' : 'revise estas aulas'}: ${revs.map(k => { const a = titulo(k); return `<a href="${a.getAttribute('href')}#revisao">${a.textContent}</a>`; }).join(' · ')}. Na aula, a caixa "Revisão de hoje" diz o que tocar.`
    : 'nenhuma revisão vencida hoje. Toque de novo o exercício da última aula que você dominou, 5 BPM mais rápido.';
  const pratica = Object.entries(todas).filter(([k, v]) => v.estado === 'em-pratica' && titulo(k) && !/^(teste-|prova-)/.test(k)).sort((x, y) => (y[1].data || '').localeCompare(x[1].data || ''))[0];
  if (pratica) { const a = titulo(pratica[0]); tr.querySelector('.tr-aula').innerHTML = `continue <a href="${a.getAttribute('href')}">${a.textContent}</a> (em prática) até registrar como dominada.`; }
})();
