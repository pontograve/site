/* Ponto Grave · página /aprender/ (Fase 3, 07/12/2026): progresso por nível, próxima aula, sequência de dias e treino do dia. Lê o pg-progresso (progresso.js). */
// P3-4: cálculo do ponto fraco (separado para o teste em testes/ponto-fraco.test.js)
window.PGFraco = todas => { const av = Object.values(todas).filter(a => a.rubrica && Object.keys(a.rubrica).length).sort((x, y) => (y.data || '').localeCompare(x.data || '')).slice(0, 5);
  if (av.length < 2) return null; const C = ['precisao', 'pulsacao', 'ruido', 'dinamica', 'expressao'];
  const st = C.map(c => { const v = av.map(a => a.rubrica[c]).filter(x => x >= 1); return { c, n: av.length, media: v.length ? v.reduce((a, b) => a + b) / v.length : 9, baixas: v.filter(x => x <= 2).length }; }).filter(x => x.media < 9);
  const f = st.sort((x, y) => x.media - y.media || y.baixas - x.baixas)[0]; return f && (f.media < 3 || f.baixas >= 2) ? f : null; };
// P3-5: trilhas escolhidas. aberta = algum módulo de "abre" com todas as aulas feitas (dominada ou concluída); proxima alterna:
// se a última aula dominada foi da trilha principal, a próxima é da especialização aberta (a 1ª ainda não dominada); senão, a principal.
window.PGTrilha = {
  aberta: (t, modFeito) => !t.abre || t.abre.some(m => modFeito(m)),
  // B3-5 (23/12): o módulo avançado da especialização tem a própria abertura (data-abre: A1 ou A3). Quem já começou uma aula dele continua com ele aberto.
  moduloAberto: (abreMod, comecou, t, modFeito) => comecou || (abreMod.length ? abreMod.some(m => modFeito(m)) : window.PGTrilha.aberta(t, modFeito)),
  proxima: (ultimaFoiEsp, essencial, daTrilha) => (!ultimaFoiEsp && daTrilha) ? daTrilha : (essencial || daTrilha || null) };
// B2-7 (23/12): nível em que o aluno está. Nível terminado → o próximo nível com aula por fazer DEPOIS dele (não volta às aulas puladas
// pelo teste de nível); só no fim de tudo procura o que ficou para trás. niveis = [{ nome, feitas, prox }] na ordem da trilha.
window.PGNivel = (niveis, nome) => { let i = niveis.findIndex(x => x.nome === nome);
  if (i < 0) { i = niveis.length - 1; while (i > 0 && !niveis[i].feitas) i--; }
  return niveis.slice(i).find(x => x.prox) || niveis.find(x => x.prox) || niveis[i]; };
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
  const atual = window.PGNivel(info, nomeNv);
  const onde = document.querySelector('.apr-onde');
  if (nomeNv || info.some(x => x.feitas)) {
    onde.querySelector('.apr-nv-nome').textContent = atual.nome;
    onde.querySelector('.apr-nv-dica').innerHTML = nomeNv === atual.nome ? `Pelo seu teste de nível. <a href="/aprender/teste/">Refazer o teste</a>` : `Pelas aulas que você já fez. <a href="/aprender/teste/">Fazer o teste de nível</a>`;
    atual.sec.classList.add('atual');
  }
  // P3-5: especializações escolhidas, ponto de abertura e alternância
  const atb = document.querySelector('.apr-trilhas'), ESC = atb ? JSON.parse(atb.dataset.cfg) : [], escolhidas = PGP.trilhas();
  const feito = k => ['dominada', 'concluida'].includes(PGP.estado(k));
  const modFeito = cod => { const m = document.querySelector(`.apr-mod[data-mod="${cod}"]`); if (!m) return false; const ls = [...m.querySelectorAll('li[data-chave]')].filter(li => !li.classList.contains('teste')); return ls.length > 0 && ls.every(li => feito(li.dataset.chave)); };
  let daTrilha = null;
  ESC.forEach(t => { const quer = escolhidas.includes(t.id);
    document.querySelectorAll(`.apr-mod-esp[data-trilha="${t.id}"]`).forEach(m => { const am = (m.dataset.abre || '').split(' ').filter(Boolean), comecou = [...m.querySelectorAll('li[data-chave]')].some(li => ['em-pratica', 'concluida', 'dominada'].includes(PGP.estado(li.dataset.chave))),
      ab = PGTrilha.moduloAberto(am, comecou, t, modFeito); m.classList.toggle('escolhida', quer); m.classList.toggle('fechada', !ab);
      const pa = m.querySelector('.esp-abre'); pa.hidden = ab; pa.textContent = ab ? '' : `Abre depois do módulo ${(am.length ? am : t.abre).join(' ou ')}.`;
      if (quer && ab && !daTrilha) daTrilha = [...m.querySelectorAll('li[data-chave]')].find(li => PGP.estado(li.dataset.chave) !== 'dominada') || null; }); });
  if (atb) atb.querySelectorAll('input').forEach(cb => { cb.checked = escolhidas.includes(cb.value);
    cb.onchange = () => { PGP.trilhas([...atb.querySelectorAll('input:checked')].map(x => x.value)); PGP.ev('trilha_escolhida', { trilha: cb.value, marcou: cb.checked ? 1 : 0 }); location.reload(); }; });
  const ultDom = Object.entries(PGP.todas()).filter(([, v]) => v.estado === 'dominada').sort((x, y) => (y[1].data || '').localeCompare(x[1].data || ''))[0];
  const ultEsp = !!(ultDom && [...document.querySelectorAll(`li[data-chave="${CSS.escape(ultDom[0])}"]`)].some(li => li.closest('.apr-esp')));
  const rv = revise.map(k => document.querySelector(`li[data-chave="${CSS.escape(k)}"]`)).find(Boolean);
  if (rv) rv.classList.add('agora');
  const p = rv || PGTrilha.proxima(ultEsp, atual && atual.prox, daTrilha);
  if (p && p === daTrilha) p.classList.add('agora');
  if (p) { const a = p.querySelector('a');
    document.querySelector('.apr-prox strong').innerHTML = `<a href="${a.getAttribute('href')}">${a.textContent}</a>`;
    document.querySelector('.apr-prox p').textContent = `${rv ? 'Revise antes · ' : p === daTrilha ? 'Especialização · ' : ''}Nível ${p.closest('.apr-nivel').dataset.nivel} · ${p.closest('.apr-mod').querySelector('h3').textContent.trim()}`;
    document.querySelector('.tr-aula').innerHTML = `<a href="${a.getAttribute('href')}">${a.textContent}</a>`;
  } else if (atual) {
    document.querySelector('.apr-prox strong').textContent = 'Você fez todas as aulas prontas!';
    document.querySelector('.apr-prox p').textContent = 'Novas aulas entram toda semana.';
    document.querySelector('.tr-aula').textContent = 'repita a aula que achou mais difícil, 5 BPM mais rápido.';
  }
  // P3-4 (11/12): ponto fraco = critério da rubrica com a menor média nas últimas 5 aulas avaliadas (fraco se média < 3 ou nota ≤ 2 em 2+ aulas)
  const af = document.querySelector('.apr-fraco');
  if (af) { const fr = window.PGFraco(PGP.todas()), lig = JSON.parse(af.dataset.ligadas);
    if (fr) { const NOME = { precisao: 'Precisão', pulsacao: 'Pulsação', ruido: 'Som limpo', dinamica: 'Dinâmica', expressao: 'Expressão' };
      const nv = (atual && atual.nome) || 'Iniciante', ks = ((lig[nv] || {})[fr.c] || []).slice(0, 3);
      af.querySelector('.af-tit').textContent = `${NOME[fr.c]}: média ${fr.media.toFixed(1).replace('.', ',')} de 4`;
      af.querySelector('.af-txt').textContent = `Nas suas últimas ${fr.n} aulas avaliadas, ${NOME[fr.c].toLowerCase()} foi a nota mais baixa${fr.baixas > 1 ? ` (2 ou menos em ${fr.baixas} delas)` : ''}. Antes de subir o andamento, reforce com:`;
      af.querySelector('.af-aulas').innerHTML = ks.map(k => { const a = document.querySelector(`li[data-chave="${CSS.escape(k)}"] a`); return a ? `<a href="${a.getAttribute('href')}">${a.textContent}</a>` : ''; }).filter(Boolean).join(' · ');
      af.hidden = !af.querySelector('.af-aulas').innerHTML; } }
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
  // P4-5 (11/12): escolher 15/30/45/60 min; a escolha fica no navegador (pg-rotina) e muda os blocos e os tempos
  const ROT = JSON.parse(tr.dataset.rotinas || '{}'), MUS = {
    30: ['Música inteira', 'toque uma música do começo ao fim sem parar: o Primeiro Groove ou uma da sua banda.'],
    45: ['Repertório', 'toque a forma inteira de uma música de memória e grave 1 tomada (botão "Gravar você tocando", embaixo do player).'],
    60: ['Repertório e criação', 'grave uma música inteira e ouça dando a nota de 1 a 4 da rubrica; depois monte uma linha nova em <a href="/blog/criar-sua-linha-de-baixo/">Criar sua linha</a>.'] };
  const rotina = m => { if (!ROT[m]) m = '15'; try { localStorage.setItem('pg-rotina', m); } catch (e) {}
    tr.querySelector('.tr-total').textContent = m;
    tr.querySelectorAll('.tr-tempo button').forEach(b => { const on = b.dataset.min === m; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
    const usa = Object.fromEntries(ROT[m]), ol = tr.querySelector('ol');
    ROT[m].forEach(([k]) => ol.appendChild(ol.querySelector(`[data-bloco="${k}"]`)));
    ol.querySelectorAll('li[data-bloco]').forEach(li => { const k = li.dataset.bloco; li.hidden = !usa[k]; if (usa[k]) li.querySelector('i').textContent = usa[k]; });
    tr.querySelector('.tr-esp').hidden = m !== '60';
    if (MUS[m]) { tr.querySelector('.tr-mus-tit').textContent = MUS[m][0]; tr.querySelector('.tr-mus').innerHTML = MUS[m][1]; } };
  tr.querySelectorAll('.tr-tempo button').forEach(b => b.onclick = () => { rotina(b.dataset.min); if (window.gtag) gtag('event', 'treino_rotina', { minutos: +b.dataset.min }); });
  let salva = null; try { salva = localStorage.getItem('pg-rotina'); } catch (e) {}
  rotina(salva || '15');
  if (pratica) { const a = titulo(pratica[0]); tr.querySelector('.tr-aula').innerHTML = `continue <a href="${a.getAttribute('href')}">${a.textContent}</a> (em prática) até registrar como dominada.`; }
})();
