/* Ponto Grave · progresso do aluno (Fase 1, 07/12/2026). Uma chave só no navegador: pg-progresso.
   aulas[chave] = { estado: 'em-pratica' | 'dominada', comp, bpm, data, quiz: [acertos por pergunta] }
   chave = 'licao-N' (lições do Iniciante) ou o slug do artigo. Migra pg-comece e pg-blog-feito na primeira visita. */
(() => {
  if (window.PGP) return;
  const CH = 'pg-progresso', hoje = () => new Date().toISOString().slice(0, 10);
  const lerJSON = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  let p = lerJSON(CH);
  if (!p || p.v !== 1) p = { v: 1, aulas: {} };
  if (!p.migrado) {
    (lerJSON('pg-comece') || []).forEach(n => { p.aulas['licao-' + n] = p.aulas['licao-' + n] || { estado: 'dominada', data: hoje(), origem: 'antigo' }; });
    (lerJSON('pg-blog-feito') || []).forEach(sl => { p.aulas[sl] = p.aulas[sl] || { estado: 'concluida', data: hoje(), origem: 'antigo' }; });
    p.migrado = hoje();
  }
  const gravar = () => { p.ultimoAcesso = hoje(); try { localStorage.setItem(CH, JSON.stringify(p)); } catch (e) {} };
  gravar();
  const ev = (nome, dados) => { if (window.gtag) gtag('event', nome, dados); };
  window.PGP = {
    aula: k => p.aulas[k] || {},
    estado: k => (p.aulas[k] || {}).estado || '',
    atualizar: (k, dados) => { p.aulas[k] = Object.assign(p.aulas[k] || {}, dados, { data: hoje() }); gravar(); return p.aulas[k]; },
    apagar: k => { delete p.aulas[k]; gravar(); },
    dominadas: lista => lista.filter(k => (p.aulas[k] || {}).estado === 'dominada'),
    exportar: () => btoa(unescape(encodeURIComponent(JSON.stringify(p)))),
    importar: cod => { const x = JSON.parse(decodeURIComponent(escape(atob(cod.trim())))); if (!x || x.v !== 1 || typeof x.aulas !== 'object') throw new Error('código inválido'); p = x; gravar(); },
    ev,
    // Fase 3: dias em que o aluno estudou (abriu uma aula) e o nível escolhido no teste
    dia: () => { const d = hoje(); p.dias = (p.dias || []).filter(x => x !== d).concat(d).slice(-120); gravar(); },
    dias: () => (p.dias || []).slice(),
    nivel: v => { if (v !== undefined) { p.nivel = v; gravar(); } return p.nivel || ''; },
    todas: () => Object.assign({}, p.aulas),
  };

  // ----- página da aula: quiz + autoavaliação -----
  const aula = document.querySelector('.aula-aval');
  if (aula) {
    const k = aula.dataset.aula, comp = aula.dataset.comp, nivel = aula.dataset.nivel, meta = +aula.dataset.bpm || 0;
    ev('aula_aberta', { aula: k, comp, nivel }); PGP.dia();
    if (!PGP.estado(k)) PGP.atualizar(k, { estado: 'em-pratica', comp });
    const perguntas = [...document.querySelectorAll('.quiz-q')];
    const quizOk = () => { const q = PGP.aula(k).quiz || []; return perguntas.every((_, i) => q[i]); };
    perguntas.forEach((q, i) => {
      const certa = +q.dataset.certa, expl = q.querySelector('.quiz-expl');
      const marcar = (j, salvar) => {
        q.querySelectorAll('button').forEach((b, bi) => { b.classList.toggle('certa', bi === certa && j === certa); b.classList.toggle('errada', bi === j && j !== certa); });
        expl.hidden = false; expl.innerHTML = j === certa ? '<strong>Certo!</strong> ' + expl.dataset.texto : '<strong>Ainda não.</strong> Releia o trecho da aula sobre isso e tente de novo.';
        expl.setAttribute('role', 'status');   // 09/12: anuncia o resultado ao leitor de tela
        if (salvar) { const a = PGP.aula(k), qq = (a.quiz || []).slice(); if (j === certa) qq[i] = 1; const er = Object.assign({}, a.erros || {}); if (j !== certa) er[i] = (er[i] || 0) + 1; PGP.atualizar(k, { quiz: qq, erros: er, comp }); ev('exercicio_resposta', { aula: k, pergunta: i + 1, acerto: j === certa ? 1 : 0 }); mostrar(); }
      };
      q.querySelectorAll('button').forEach((b, bi) => b.onclick = () => marcar(bi, true));
      if ((PGP.aula(k).quiz || [])[i]) marcar(certa, false);
    });
    const caixa = aula.querySelector('.aval-res'), form = aula.querySelector('.aval-form');
    const mostrar = () => {
      const a = PGP.aula(k), dom = a.estado === 'dominada';
      aula.classList.toggle('dominada', dom);
      if (form) form.hidden = dom;
      caixa.hidden = !dom && !a.tentou;
      if (dom) caixa.innerHTML = `<strong>✓ ${aula.dataset.rotulo || 'Lição dominada'}${a.bpm ? ` a ${a.bpm} BPM` : ''}.</strong> Quando quiser, siga para a próxima. <button type="button" class="aval-refazer">Refazer</button>`;
      else if (a.tentou) caixa.innerHTML = a.tentou;
      document.dispatchEvent(new CustomEvent('pg-progresso'));
      const r = caixa.querySelector('.aval-refazer'); if (r) r.onclick = () => { PGP.atualizar(k, { estado: 'em-pratica', tentou: '' }); mostrar(); };
    };
    const registrar = (bpm, trastejou, noUm) => {
      const falta = [];
      if (!quizOk()) falta.push('acerte as perguntas acima');
      if (meta && bpm < meta) falta.push(`chegue a ${meta} BPM (você tocou a ${bpm}; suba 5 BPM por dia)`);
      if (trastejou) falta.push('deixe todas as notas limpas, sem trastejar');
      if (noUm === false) falta.push('chegue no tempo 1 de cada compasso (conte em voz alta)');
      if (!falta.length) { PGP.atualizar(k, { estado: 'dominada', bpm: bpm || undefined, comp, tentou: '' }); ev('competencia_dominada', { aula: k, comp, nivel, bpm: bpm || 0 }); }
      else PGP.atualizar(k, { estado: 'em-pratica', comp, tentou: `<strong>Quase lá.</strong> Para marcar como dominada: ${falta.join('; ')}. Continue praticando e registre de novo.` });
      mostrar();
    };
    if (form) form.onsubmit = e => {
      e.preventDefault();
      const f = new FormData(form);
      registrar(+(f.get('bpm') || 0), f.get('trastejou') === 'sim', f.get('noum') ? f.get('noum') === 'sim' : null);
    };
    mostrar();
  }

  // ----- exportar / importar -----
  const box = document.querySelector('.progresso-levar');
  if (box) {
    const area = box.querySelector('textarea'), msg = box.querySelector('.pl-msg');
    box.querySelector('.pl-exportar').onclick = () => { area.value = PGP.exportar(); area.select(); try { navigator.clipboard.writeText(area.value); msg.textContent = 'Código copiado. Cole no outro aparelho, nesta mesma página.'; } catch (e) { msg.textContent = 'Copie o código acima e cole no outro aparelho.'; } };
    box.querySelector('.pl-importar').onclick = () => { try { PGP.importar(area.value); msg.textContent = 'Progresso importado. Recarregando…'; setTimeout(() => location.reload(), 600); } catch (e) { msg.textContent = 'Esse código não funcionou. Confira se copiou inteiro.'; } };
  }
})();
