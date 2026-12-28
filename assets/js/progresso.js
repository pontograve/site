/* Ponto Grave · progresso do aluno (Fase 1, 07/12/2026). Uma chave só no navegador: pg-progresso.
   aulas[chave] = { estado: 'em-pratica' | 'dominada', comp, bpm, data, quiz: [acertos por pergunta] }
   chave = 'licao-N' (lições do Iniciante) ou o slug do artigo. Migra pg-comece e pg-blog-feito na primeira visita. */
(() => {
  if (window.PGP) return;
  /* P1-1 (10/12/2026) · formato v2, SÓ ACRÉSCIMOS. Por aula, além do v1: rubrica {precisao, pulsacao, ruido, dinamica, expressao} (1–4),
     revisoes [datas], proxima_revisao, via 'aula' | 'teste' | 'diagnostico'. No topo: testes {ID: {estado, data, ...}} e trilhas [nomes].
     Objeto sem v = v1; ganha v: 2 na próxima gravação. Nenhum estado muda e nada é apagado: campos desconhecidos são mantidos.
     Cópia de segurança em pg-progresso-copia: se uma aba com o progresso.js antigo (que zerava tudo que não fosse v: 1)
     regravar a chave, as aulas são recuperadas da cópia na próxima visita. */
  const CH = 'pg-progresso', COPIA = 'pg-progresso-copia', hoje = () => window.PG_HOJE_TESTE || new Date().toISOString().slice(0, 10);   // PG_HOJE_TESTE: só nos testes (data simulada)
  // P3-1 (11/12): revisão espaçada. Aula dominada (ou concluída) volta para revisão depois de 1 dia, mais 3, mais 7 e mais 21 (dias 1, 4, 11 e 32; rev_n = degrau atual).
  // Revisão feita: sobe um degrau; depois do 21 a aula sai da fila (proxima_revisao = ''). 2 falhas seguidas: dominada vira concluída e recomeça do +1.
  const PASSOS = [1, 3, 7, 21], MAX_DIA = 3, mais = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
  const ehTeste = (k, a) => /^(teste-|prova-)/.test(k) || (a || {}).via === 'teste';
  const lerJSON = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const obj = x => x && typeof x === 'object' && !Array.isArray(x);
  const VIAS = ['aula', 'teste', 'diagnostico'], CRIT = ['precisao', 'pulsacao', 'ruido', 'dinamica', 'expressao'];
  const PESO = { dominada: 3, concluida: 2, 'em-pratica': 1 };
  // P2-7: critérios avaliados e nota mínima por nível. No Iniciante, dinâmica e expressão ainda não foram ensinadas: não entram.
  const MINIMO = { Iniciante: { precisao: 3, pulsacao: 3, ruido: 2 }, 'Intermediário': { precisao: 3, pulsacao: 3, ruido: 3, dinamica: 3, expressao: 2 },
    'Avançado': { precisao: 3, pulsacao: 4, ruido: 3, dinamica: 3, expressao: 3 }, Profissional: { precisao: 3, pulsacao: 4, ruido: 3, dinamica: 3, expressao: 3 } };
  const DICA = { precisao: 'precisão: toque 3 passadas seguidas sem errar nota (diminua o andamento se precisar)', pulsacao: 'pulsação: fique junto do clique do começo ao fim e chegue no 1 de cada compasso',
    ruido: 'ruído: abafe as cordas que não tocam e aperte perto do traste', dinamica: 'dinâmica: deixe todas as notas com o mesmo volume', expressao: 'expressão: respeite a duração e as pausas da referência' };
  // aceita v1, v2 ou sem v; devolve um objeto v2 sem perder nada
  const normalizar = x => {
    if (!obj(x) || (x.v !== undefined && x.v !== 1 && x.v !== 2)) return null;
    const n = Object.assign({}, x, { v: 2 });
    n.aulas = obj(x.aulas) ? x.aulas : {};
    n.testes = obj(x.testes) ? x.testes : {};
    n.trilhas = Array.isArray(x.trilhas) ? x.trilhas.filter(t => typeof t === 'string') : [];
    return n;
  };
  // junta a cópia ao principal: fica o estado mais avançado de cada aula (só usada para recuperar o que uma aba antiga zerou)
  const juntar = (p, c) => {
    Object.keys(c.aulas).forEach(k => { const a = p.aulas[k], b = c.aulas[k]; if (!a || (PESO[b.estado] || 0) > (PESO[a.estado] || 0)) p.aulas[k] = Object.assign({}, a || {}, b); });
    Object.keys(c.testes).forEach(k => { if (!p.testes[k]) p.testes[k] = c.testes[k]; });
    c.trilhas.forEach(t => { if (!p.trilhas.includes(t)) p.trilhas.push(t); });
    ['nivel', 'migrado'].forEach(k => { if (c[k] && !p[k]) p[k] = c[k]; });
    if (c.dias) p.dias = [...new Set([...(c.dias || []), ...(p.dias || [])])].sort().slice(-120);
    return p;
  };
  const bruto = lerJSON(CH), copia = normalizar(lerJSON(COPIA));
  let p = normalizar(bruto);
  if (!p) p = copia ? Object.assign({}, copia) : normalizar({ aulas: {} });
  else if (copia && bruto.v !== 2) juntar(p, copia);   // a chave voltou para v1 depois de já ser v2: aba antiga regravou
  if (!p.migrado) {
    (lerJSON('pg-comece') || []).forEach(n => { p.aulas['licao-' + n] = p.aulas['licao-' + n] || { estado: 'dominada', data: hoje(), origem: 'antigo' }; });
    (lerJSON('pg-blog-feito') || []).forEach(sl => { p.aulas[sl] = p.aulas[sl] || { estado: 'concluida', data: hoje(), origem: 'antigo' }; });
    p.migrado = hoje();
  }
  if (!p.revMigrado) {
    const porDia = {}, livre = d => { while ((porDia[d] || 0) >= MAX_DIA) d = mais(d, 1); porDia[d] = (porDia[d] || 0) + 1; return d; };
    Object.entries(p.aulas).filter(([k, a]) => ['dominada', 'concluida'].includes(a.estado) && !ehTeste(k, a) && !('proxima_revisao' in a))
      .sort((x, y) => (x[1].data || '').localeCompare(y[1].data || '')).forEach(([k, a]) => {
        // o primeiro degrau que ainda cai no futuro a partir da data da aula; se todos já passaram, o +21 a partir de amanhã
        const base = /^\d{4}-\d{2}-\d{2}$/.test(a.data || '') ? a.data : hoje(); let n = PASSOS.findIndex(d => mais(base, d) > hoje());
        if (n < 0) n = PASSOS.length - 1; a.rev_n = n; a.proxima_revisao = livre(n === PASSOS.length - 1 && mais(base, PASSOS[n]) <= hoje() ? mais(hoje(), 1) : mais(base, PASSOS[n])); });
    p.revMigrado = hoje();
  }
  const gravar = () => { p.v = 2; p.ultimoAcesso = hoje(); try { const s = JSON.stringify(p); localStorage.setItem(CH, s); localStorage.setItem(COPIA, s); } catch (e) {} };
  gravar();
  // limpa o que chega nos campos novos (nota 1–4, via conhecida, datas AAAA-MM-DD)
  const ehData = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const limpar = d => {
    const o = Object.assign({}, d);
    if ('rubrica' in o) { const r = {}; if (obj(o.rubrica)) CRIT.forEach(c => { const v = +o.rubrica[c]; if (v >= 1 && v <= 4) r[c] = Math.round(v); }); o.rubrica = r; }
    if ('via' in o && !VIAS.includes(o.via)) delete o.via;
    if ('revisoes' in o) o.revisoes = Array.isArray(o.revisoes) ? o.revisoes.filter(ehData) : [];
    if ('proxima_revisao' in o && o.proxima_revisao !== '' && !ehData(o.proxima_revisao)) delete o.proxima_revisao;
    return o;
  };
  const ev = (nome, dados) => { if (window.gtag) gtag('event', nome, dados); };
  window.PGP = {
    aula: k => p.aulas[k] || {},
    estado: k => (p.aulas[k] || {}).estado || '',
    atualizar: (k, dados) => { const antes = (p.aulas[k] || {}).estado; p.aulas[k] = Object.assign(p.aulas[k] || {}, limpar(dados), { data: hoje() });
      const a = p.aulas[k]; if (['dominada', 'concluida'].includes(a.estado) && !['dominada', 'concluida'].includes(antes) && !ehTeste(k, a) && a.via !== 'diagnostico') Object.assign(a, { rev_n: 0, rev_falhas: 0, proxima_revisao: mais(hoje(), PASSOS[0]) });
      gravar(); return p.aulas[k]; },
    // P3-1: revisões vencidas (as mais atrasadas primeiro), no máximo 3 por dia; revisar(k, ok) registra o resultado
    // P3-2 (11/12): resultado do teste de nível por assunto. Aulas puladas → 'concluida' com via 'diagnostico' (só as que o aluno nunca abriu;
    // nada é rebaixado) e revisão a partir do dia 7, espalhada em até 3 por dia; 'revise antes' fica guardado em p.diagnostico.revise.
    diagnosticar: r => { const porDia = {}; Object.values(p.aulas).forEach(a => { if (a.proxima_revisao) porDia[a.proxima_revisao] = (porDia[a.proxima_revisao] || 0) + 1; });
      const livre = d => { while ((porDia[d] || 0) >= MAX_DIA) d = mais(d, 1); porDia[d] = (porDia[d] || 0) + 1; return d; };
      (r.pular || []).forEach(k => { if (p.aulas[k] && p.aulas[k].estado) return; p.aulas[k] = { estado: 'concluida', via: 'diagnostico', data: hoje(), rev_n: 2, rev_falhas: 0, proxima_revisao: livre(mais(hoje(), 7)) }; });
      p.diagnostico = { data: hoje(), dom: Object.assign({}, r.dom || {}), entrada: r.entrada || 0, revise: (r.revise || []).filter(k => (p.aulas[k] || {}).estado !== 'dominada') };
      ev('diagnostico', { entrada: r.entrada || 0, pulou: (r.pular || []).length, revise: (r.revise || []).length }); gravar(); },
    diagnostico: () => JSON.parse(JSON.stringify(p.diagnostico || {})),
    // P3-3 (11/12): resultado das ferramentas da aula. ouvido(k, modo, certas, de, meta, modos): guarda o melhor de cada modo em a.ouvido;
    // a aula vira 'em-pratica' ao jogar e 'dominada' quando todos os modos da página passaram da meta. linha(k, txt): guarda a linha criada
    // em a.linha (a aula de criar continua pedindo o registro do BPM para ficar dominada). Nada rebaixa uma aula já dominada.
    // B2-5 (23/12): req = { dias, perguntas } nas aulas que se registram pelo treino: exige também o quiz certo e, com dias: 2, passar em 2 datas.
    // Registro de antes (passou sem datas) conta como 1 dia. treino() devolve o que falta.
    treino: (k, modos, req) => { const a = p.aulas[k] || {}, o = a.ouvido || {}, dias = (req || {}).dias || 1, q = a.quiz || [];
      const lista = modos.map(m => { const x = o[m] || {}, d = x.datas ? x.datas.length : x.passou ? 1 : 0; return { modo: m, dias: Math.min(d, dias), ok: d >= dias, hoje: (x.datas || []).includes(hoje()) }; });
      const quiz = Array.from({ length: (req || {}).perguntas || 0 }, (_, i) => q[i]).every(Boolean);
      return { quiz, lista, ok: quiz && lista.every(x => x.ok) }; },
    ouvido: (k, modo, certas, de, meta, modos, req) => { const a = p.aulas[k] || {}, o = Object.assign({}, a.ouvido || {}), ant = o[modo] || {};
      o[modo] = { certas: Math.max(certas, ant.certas || 0), de, meta, data: hoje(), passou: !!ant.passou || certas >= meta,
        datas: [...new Set([...(ant.datas || (ant.passou && ant.data ? [ant.data] : [])), ...(certas >= meta ? [hoje()] : [])])].slice(-10) };
      if (req) PGP.atualizar(k, { ouvido: o });
      const tudo = req && req.so ? false : req ? PGP.treino(k, modos || [modo], req).ok : (modos || [modo]).every(m => (o[m] || {}).passou), est = a.estado === 'dominada' ? 'dominada' : tudo ? 'dominada' : a.estado || 'em-pratica';
      ev('ferramenta_aula', { aula: k, tipo: 'ouvido', modo, certas }); return PGP.atualizar(k, { ouvido: o, estado: est, via: 'aula' }); },
    linha: (k, txt) => { const a = p.aulas[k] || {}; ev('ferramenta_aula', { aula: k, tipo: 'linha' });
      return PGP.atualizar(k, { linha: { txt: String(txt).slice(0, 200), data: hoje() }, estado: a.estado || 'em-pratica' }); },
    revisoesHoje: () => Object.entries(p.aulas).filter(([k, a]) => a.proxima_revisao && a.proxima_revisao <= hoje() && !ehTeste(k, a) && (a.revisoes || []).slice(-1)[0] !== hoje())
      .sort((x, y) => x[1].proxima_revisao.localeCompare(y[1].proxima_revisao)).slice(0, Math.max(0, MAX_DIA - Object.values(p.aulas).filter(a => (a.revisoes || []).includes(hoje())).length)).map(([k]) => k),
    revisar: (k, ok) => { const a = p.aulas[k]; if (!a) return; a.revisoes = (a.revisoes || []).filter(d => d !== hoje()).concat(hoje());
      if (ok) { a.rev_falhas = 0; a.rev_n = (a.rev_n || 0) + 1; a.proxima_revisao = a.rev_n < PASSOS.length ? mais(hoje(), PASSOS[a.rev_n]) : ''; }
      else { a.rev_falhas = (a.rev_falhas || 0) + 1; if (a.rev_falhas >= 2) { if (a.estado === 'dominada') a.estado = 'concluida'; a.rev_n = 0; a.rev_falhas = 0; Object.values(a.ouvido || {}).forEach(o => { o.passou = false; o.datas = []; }); } a.proxima_revisao = mais(hoje(), 1); }
      ev('revisao', { aula: k, ok: ok ? 1 : 0, degrau: a.rev_n || 0 }); gravar(); return Object.assign({}, a); },
    // v2 (10/12): testes de módulo/prova e trilhas (especializações) escolhidas
    teste: (id, dados) => { if (dados !== undefined) { p.testes[id] = Object.assign(p.testes[id] || {}, dados, { data: hoje() }); gravar(); } return Object.assign({}, p.testes[id] || {}); },
    testes: () => Object.assign({}, p.testes),
    trilhas: lista => { if (Array.isArray(lista)) { p.trilhas = [...new Set(lista.filter(t => typeof t === 'string'))]; gravar(); } return p.trilhas.slice(); },
    versao: () => p.v,
    apagar: k => { delete p.aulas[k]; gravar(); },
    dominadas: lista => lista.filter(k => (p.aulas[k] || {}).estado === 'dominada'),
    // P2-7 (10/12): mínimo da rubrica por nível (assessment-framework §2). Devolve os critérios abaixo do mínimo.
    rubricaFalta: (nivel, r) => { const m = MINIMO[nivel] || MINIMO.Iniciante; return Object.keys(m).filter(c => !(+((r || {})[c]) >= m[c])); },
    // B2-3/B2-6 (23/12): vale a nota mais alta entre a do nível, a da prova (rubMin) e a da própria aula (extra, ex.: ruído 3 em "abafar")
    exigida: (nivel, c, rubMin, extra) => Math.max((MINIMO[nivel] || MINIMO.Iniciante)[c] || 0, +rubMin || 0, +((extra || {})[c]) || 0),
    // troca campos sem mexer na data da aula (usado só para ler o formato antigo)
    converter: (k, dados) => { if (p.aulas[k]) { Object.assign(p.aulas[k], dados); gravar(); } },
    criterios: nivel => Object.keys(MINIMO[nivel] || MINIMO.Iniciante),
    todasBruto: () => JSON.parse(JSON.stringify(p)),
    exportar: () => btoa(unescape(encodeURIComponent(JSON.stringify(p)))),
    importar: cod => { const t = String(cod).trim(), bruto = JSON.parse(t.startsWith('{') ? t : decodeURIComponent(escape(atob(t))));
      if (!obj(bruto) || !obj(bruto.aulas)) throw new Error('não é um progresso');   // P4-1: arquivo sem aulas não apaga o progresso
      const x = normalizar(bruto);   // P4-1: aceita o código ou o arquivo .json
      if (!x || !obj(x.aulas)) throw new Error('código inválido'); p = x; gravar(); },   // aceita códigos v1 (de antes de 10/12) e v2
    ev,
    // Fase 3: dias em que o aluno estudou (abriu uma aula) e o nível escolhido no teste
    dia: () => { const d = hoje(); p.dias = (p.dias || []).filter(x => x !== d).concat(d).slice(-120); gravar(); },
    dias: () => (p.dias || []).slice(),
    nivel: v => { if (v !== undefined) { p.nivel = v; gravar(); } return p.nivel || ''; },
    todas: () => Object.assign({}, p.aulas),
  };

  // B5-8 (23/12/2026): da 2ª revisão em diante (3, 7 e 21 dias), a mesma linha em outro tom, um tom diferente em cada vez.
  // O aluno tenta sozinho; o botão mostra a resposta no player e volta ao tom da aula. Quem pulou a aula pelo teste de nível revê no tom original.
  function outroTom(aula, a, alvo) {
    const c = JSON.parse(aula.dataset.revtom || 'null'), n = a.rev_n || 0, T = window.PGTom; if (!c || !T || n < 1 || a.via === 'diagnostico') return null;
    const cx = document.querySelectorAll('.tab-troca')[c.p], pre = cx && cx.querySelectorAll('pre')[c.s], bt = cx && cx.querySelectorAll('.troca-bt')[c.s], k = c.k[Math.min(n, 3) - 1]; if (!pre || !bt) return null;
    const antes = pre.textContent, max = Math.max(14, ...antes.split('\n').filter(l => /^[A-G]\|/.test(l)).flatMap(l => (l.match(/\d+/g) || []).map(Number))) + 2, novo = T.transpor(antes, k, max); if (!novo) return null;
    const de = T.cifras(antes), para = T.cifras(novo), bonito = s => s.replace(/#/g, '♯').replace(/([A-G(\/\d])b/g, '$1♭'), pares = [...new Set(de.map((x, i) => `${bonito(x)} → <b>${bonito(para[i])}</b>`))];
    const abre = +(cx.dataset || {}).bpm || 0; if (abre && (!alvo || abre < alvo)) alvo = abre;   // linha mais lenta que a meta da aula (ex.: groove do gospel, 70; shout, 120)
    const quanto = { 1: 'meio tom acima', 2: 'um tom acima', 3: 'um tom e meio acima', 4: 'dois tons acima', 5: 'dois tons e meio acima', '-1': 'meio tom abaixo', '-2': 'um tom abaixo', '-3': 'um tom e meio abaixo' }[k];
    return { li: `<li>Hoje, <b>em outro tom</b>: toque a linha “${bt.textContent}” <b>${quanto}</b>, ${alvo ? `a <b>${alvo} BPM</b>` : 'devagar e no clique'}, 3 passadas seguidas.<br><span class="rev-acordes">${pares.join(' · ')}</span><br>Tente achar sozinho primeiro. <button type="button" class="rev-tom" aria-pressed="false">Conferir no player</button></li>`,
      ligar: b => { const tit = cx.querySelector('.troca-tit'), t0 = tit ? tit.textContent : ''; let on = false;
        b.onclick = async () => { if (!cx.pgAtualizar) return; on = !on; b.textContent = on ? 'Voltar ao tom da aula' : 'Conferir no player'; b.setAttribute('aria-pressed', on);
          if (!bt.classList.contains('on')) bt.click(); if (tit) tit.textContent = on ? `Revisão · ${quanto}` : t0; await cx.pgAtualizar(c.s, on ? novo : antes); if (on) { cx.scrollIntoView({ block: 'start' }); ev('revisao_tom', { aula: aula.dataset.aula, casas: k }); } }; } };
  }
  // ----- página da aula: quiz + autoavaliação -----
  const aula = document.querySelector('.aula-aval');
  if (aula) {
    const k = aula.dataset.aula, comp = aula.dataset.comp, nivel = aula.dataset.nivel, meta = +aula.dataset.bpm || 0;
    ev('aula_aberta', { aula: k, comp, nivel }); PGP.dia();
    if (!PGP.estado(k)) PGP.atualizar(k, { estado: 'em-pratica', comp });
    // Lote C (28/12): "Refazer" troca as perguntas tiradas das aulas (data-nova = inédita, fica) pelas do banco (template .quiz-reserva) e embaralha a ordem.
    // O sorteio fica guardado em a.sorteio (ids); sem ele, ou se alguma pergunta saiu do site, vale a lista normal da página.
    const quadro = aula.querySelector('.aula-quiz'), banco = quadro && quadro.querySelector('.quiz-reserva'), doBanco = banco && banco.content ? [...banco.content.querySelectorAll('.quiz-q')] : [];
    const sort0 = PGP.aula(k).sorteio || [], todasQ = [...document.querySelectorAll('.quiz-q'), ...doBanco], achadas = sort0.map(id => todasQ.find(q => q.dataset.q === id));
    if (doBanco.length && achadas.length && achadas.every(Boolean) && achadas.length === todasQ.length - doBanco.length) {
      const sobra = todasQ.filter(q => !achadas.includes(q)); achadas.forEach((q, i) => { quadro.insertBefore(q, banco); q.querySelector('.quiz-p b').textContent = `${i + 1}.`; }); sobra.forEach(q => banco.content.appendChild(q)); }
    const perguntas = [...document.querySelectorAll('.quiz-q')];
    const sortear = () => { const reserva = banco && banco.content ? [...banco.content.querySelectorAll('.quiz-q')] : []; if (!reserva.length) return {};
      const mix = l => l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]), daAula = perguntas.filter(q => !('nova' in q.dataset)), sai = new Set(mix(daAula.length ? daAula : perguntas).slice(0, reserva.length));
      const novo = mix([...perguntas.filter(q => !sai.has(q)), ...mix(reserva).slice(0, sai.size)]).map(q => q.dataset.q);
      const er = PGP.aula(k).erros || {}, erros = {}; Object.keys(er).forEach(i => { const j = perguntas[i] ? novo.indexOf(perguntas[i].dataset.q) : -1; if (j >= 0) erros[j] = er[i]; });   // o erro acompanha a pergunta, não a posição
      return { sorteio: novo, resp_ids: novo, erros }; };
    // P3-1: revisão vencida → caixa no topo da avaliação: a pergunta que você mais errou, o exercício 10 BPM abaixo da meta e a pulsação
    if (PGP.revisoesHoje().includes(k) || (/[?&#]revisao/.test(location.href) && (PGP.aula(k).proxima_revisao || '') && PGP.aula(k).proxima_revisao <= hoje())) {
      const a = PGP.aula(k), er = a.erros || {}, iq = Object.keys(er).sort((x, y) => er[y] - er[x])[0], q = perguntas[+iq || 0];
      const bx = document.createElement('div'); bx.className = 'aval-revisao'; bx.setAttribute('role', 'region'); bx.setAttribute('aria-label', 'Revisão de hoje');
      const alvo = meta ? Math.max(40, meta - 10) : 0, tom = outroTom(aula, a, alvo);
      bx.innerHTML = `<strong>Revisão de hoje</strong> (${['1 dia', '3 dias', '7 dias', '21 dias'][a.rev_n || 0]} depois)<ol>${q ? `<li>Responda de novo: <a href="#rev-q">${q.querySelector('.quiz-p').textContent.replace(/^\d+\.\s*/, '')}</a></li>` : ''}${tom ? tom.li : alvo ? `<li>Toque o exercício a <b>${alvo} BPM</b> (10 abaixo da meta), 3 passadas seguidas.</li>` : '<li>Toque (ou refaça) o exercício principal da aula, 3 passadas seguidas.</li>'}<li>Pulsação: você ficou junto do clique do começo ao fim?</li></ol><div class="rev-bts"><button type="button" class="btn btn-ouro rev-ok">Sim, saiu firme</button> <button type="button" class="btn btn-linha rev-nao">Ainda não</button></div><p class="rev-msg" role="status"></p>`;
      if (q) q.id = 'rev-q'; aula.prepend(bx);
      if (tom) tom.ligar(bx.querySelector('.rev-tom'));
      const fim = ok => { const r = PGP.revisar(k, ok); bx.querySelector('.rev-bts').hidden = true;
        bx.querySelector('.rev-msg').textContent = ok ? (r.proxima_revisao ? `Boa! Próxima revisão em ${r.proxima_revisao.split('-').reverse().join('/')}.` : 'Boa! Esta aula saiu da fila de revisões.') : (r.estado === 'concluida' && r.rev_n === 0 ? 'Duas revisões seguidas sem firmeza: a aula volta para prática. Toque o exercício e registre de novo quando estiver firme.' : 'Sem problema: ela volta amanhã.'); };
      bx.querySelector('.rev-ok').onclick = () => fim(true); bx.querySelector('.rev-nao').onclick = () => fim(false);
    }
    // P2-8 (11/12): teste de módulo (data-minimo): vale a 1ª resposta de cada pergunta (resp = índice escolhido) e passa com 80%
    const minimo = +aula.dataset.minimo || 0, idTeste = aula.dataset.teste || '', reforco = JSON.parse(aula.dataset.reforco || '{}');
    // B2-1 (23/12): resp guarda o índice da opção no texto da aula (data-o), não a posição na tela (resp_v: 2). Respostas de antes são convertidas
    // pelo giro antigo; testes do Iniciante (que não guardavam a 1ª resposta) aproveitam as perguntas já acertadas. Nada é zerado.
    const opcoes = q => [...q.querySelectorAll('.quiz-ops button')], certaO = q => +opcoes(q)[+q.dataset.certa].dataset.o;
    // Fase 4 (24/12): cada resposta pertence a uma pergunta (data-q), não a uma posição. resp_ids guarda a ordem em que foram dadas; quando a lista
    // do teste muda, a resposta vai junto com a pergunta e a pergunta nova fica livre. Sem resp_ids, vale a ordem publicada até 23/12 (data-antes).
    const ids = perguntas.map(q => q.dataset.q || '');
    if (minimo && (PGP.aula(k).resp_v !== 2 || (PGP.aula(k).resp_ids || []).join() !== ids.join())) { const a = PGP.aula(k), v = a.resp || [], antes = JSON.parse(aula.dataset.antes || 'null') || perguntas.map(q => [q.dataset.q, +q.dataset.giro || 0, certaO(q)]);
      const ordem = a.resp_ids || antes.map(x => x[0]);
      PGP.converter(k, { resp_v: 2, resp_ids: ids, resp: perguntas.map(q => { const i = ordem.indexOf(q.dataset.q); if (i < 0) return null; if (a.resp_v === 2) return v[i] != null ? v[i] : null;
        return v[i] != null ? (v[i] + antes[i][1]) % opcoes(q).length : !v.length && (a.quiz || [])[i] ? certaO(q) : null; }) }); }
    const precisa = Math.ceil(minimo * perguntas.length - 1e-9);
    const placar = () => { const r = PGP.aula(k).resp || []; return { respondidas: perguntas.filter((_, i) => r[i] != null).length, acertos: perguntas.filter((q, i) => r[i] === certaO(q)).length }; };
    const quizOk = () => { if (minimo) { const pl = placar(); return pl.respondidas === perguntas.length && pl.acertos >= precisa; } const q = PGP.aula(k).quiz || []; return perguntas.every((_, i) => q[i]); };
    perguntas.forEach((q, i) => {
      const certa = +q.dataset.certa, expl = q.querySelector('.quiz-expl');
      // P4-4 (11/12): cada alternativa errada traz o porquê (campo erradas no .md → data-por no botão)
      const porQue = j => { const b = q.querySelectorAll('.quiz-ops button')[j]; return b && b.dataset.por ? b.dataset.por + ' ' : ''; };
      const marcar = (j, salvar) => {
        q.querySelectorAll('button').forEach((b, bi) => { b.classList.toggle('certa', bi === certa && j === certa); b.classList.toggle('errada', bi === j && j !== certa); });
        expl.hidden = false; expl.innerHTML = j === certa ? '<strong>Certo!</strong> ' + expl.dataset.texto : '<strong>Ainda não.</strong> ' + (porQue(j) ? porQue(j) + 'Tente outra.' : 'Releia o trecho da aula sobre isso e tente de novo.');
        expl.setAttribute('role', 'status');   // 09/12: anuncia o resultado ao leitor de tela
        if (salvar) { const a = PGP.aula(k), qq = (a.quiz || []).slice(); if (j === certa) qq[i] = 1; const er = Object.assign({}, a.erros || {}); if (j !== certa) er[i] = (er[i] || 0) + 1; PGP.atualizar(k, { quiz: qq, erros: er, comp }); ev('exercicio_resposta', { aula: k, pergunta: i + 1, acerto: j === certa ? 1 : 0 }); mostrar(); }
      };
      if (minimo) {
        const fixar = j => { q.querySelectorAll('button').forEach((b, bi) => { b.disabled = true; b.classList.toggle('certa', bi === certa); b.classList.toggle('errada', bi === j && j !== certa); });
          expl.hidden = false; expl.setAttribute('role', 'status');
          expl.innerHTML = j === certa ? '<strong>Certo!</strong> ' + expl.dataset.texto : `<strong>Errou.</strong> ${porQue(j)}${expl.dataset.texto}${q.dataset.url ? ` Reveja <a href="${q.dataset.url}">${q.dataset.tit}</a>.` : ''}`; };
        q.querySelectorAll('button').forEach((b, bi) => b.onclick = () => { const r = (PGP.aula(k).resp || []).slice(); if (r[i] != null) return; r[i] = +b.dataset.o; PGP.atualizar(k, { resp: r, resp_v: 2, resp_ids: ids, comp }); ev('exercicio_resposta', { aula: k, pergunta: i + 1, acerto: bi === certa ? 1 : 0 }); fixar(bi); mostrar(); });
        const r0 = (PGP.aula(k).resp || [])[i]; if (r0 != null) fixar(opcoes(q).findIndex(b => +b.dataset.o === r0));
        return;
      }
      q.querySelectorAll('button').forEach((b, bi) => b.onclick = () => marcar(bi, true));
      if ((PGP.aula(k).quiz || [])[i]) marcar(certa, false);
    });
    const caixa = aula.querySelector('.aval-res'), form = aula.querySelector('.aval-form');
    // B2-5: aula que se registra pelo treino de ouvido + quiz (data-treino)
    const treino = aula.dataset.treino ? { ...JSON.parse(aula.dataset.treino), perguntas: perguntas.length } : null, atl = aula.querySelector('.at-lista');
    const modosPag = () => [...document.querySelectorAll('.ouvido, .cifrar')].map(c => c.dataset.modo || 'cifra');
    const NOME_T = { mm: 'Maior ou menor', grau: 'IV ou V', dir: 'Sobe, desce ou igual', int: 'Terça, quinta ou oitava', linha: 'Ditado de 4 notas', func: 'Função do acorde', mt: 'Meio tom ou tom', rs: 'Reto ou com swing', amc: 'Am ou C', ton: 'Ache a tônica', grau4: 'I, IV, V ou vi', cad: 'Como a frase termina', cifra: 'Escreva a cifra' };
    const verTreino = () => { const t = PGP.treino(k, modosPag(), treino);
      if (atl) atl.innerHTML = `<li class="${t.quiz ? 'ok' : ''}">${t.quiz ? '✓' : '○'} Perguntas da aula: ${t.quiz ? 'certas' : 'faltam acertar'}</li>` + t.lista.map(x => `<li class="${x.ok ? 'ok' : ''}">${x.ok ? '✓' : '○'} Treino "${NOME_T[x.modo] || x.modo}": ${x.ok ? 'passou' : treino.dias > 1 && x.dias ? `passou em ${x.dias} de ${treino.dias} dias${x.hoje ? ' (volte outro dia)' : ''}` : 'falta passar'}</li>`).join('');
      if (t.ok && PGP.estado(k) !== 'dominada') { PGP.atualizar(k, { estado: 'dominada', comp, tentou: '' }); ev('competencia_dominada', { aula: k, comp, nivel, bpm: 0 }); } };
    let pintando = false;
    if (treino) document.addEventListener('pg-progresso', () => { if (!pintando) mostrar(); });
    const mostrar = () => { pintando = true; if (treino) verTreino(); pintar(); pintando = false; };
    const pintar = () => {
      const a = PGP.aula(k), dom = a.estado === 'dominada';
      aula.classList.toggle('dominada', dom);
      if (form) form.hidden = dom;
      caixa.hidden = !dom && !a.tentou;
      if (dom) caixa.innerHTML = `<strong>✓ ${aula.dataset.rotulo || 'Lição dominada'}${a.bpm ? ` a ${a.bpm} BPM` : ''}.</strong> Quando quiser, siga para a próxima.${treino ? '' : ' <button type="button" class="aval-refazer">Refazer</button>'}`;
      else if (a.tentou) caixa.innerHTML = a.tentou;
      document.dispatchEvent(new CustomEvent('pg-progresso'));
      const r = caixa.querySelector('.aval-refazer'); if (r) r.onclick = () => { if (minimo) { PGP.atualizar(k, { estado: 'em-pratica', tentou: '', resp: [], resp_v: 2, resp_ids: ids, quiz: [], ...sortear() }); location.reload(); return; } PGP.atualizar(k, { estado: 'em-pratica', tentou: '' }); mostrar(); };
    };
    // P2-7 (10/12): "dominada" = quiz + BPM meta + rubrica no mínimo do nível (+ confirmações da tarefa, ex.: "de memória" na prova)
    const registrar = (bpm, rubrica, conf) => {
      const falta = [];
      if (minimo) { const pl = placar(); if (pl.respondidas < perguntas.length) falta.push(`responda as ${perguntas.length} perguntas`); else if (pl.acertos < precisa) falta.push(`você acertou ${pl.acertos} de ${perguntas.length} perguntas de primeira (o mínimo é ${precisa})`); }
      else if (!quizOk()) falta.push('acerte as perguntas acima');
      if (meta && bpm < meta) falta.push(`chegue a ${meta} BPM (você tocou a ${bpm}; suba 5 BPM depois de 3 passadas sem erro)`);
      // P2-9 (11/12): data-rubmin (prova do nível) = nota mínima igual em todos os critérios, mais exigente que o mínimo da aula
      const rubEx = JSON.parse(aula.dataset.rubex || '{}'), pede = c => PGP.exigida(nivel, c, aula.dataset.rubmin, rubEx), fracos = rubrica ? PGP.criterios(nivel).filter(c => !(+rubrica[c] >= pede(c))) : [];
      fracos.forEach(c => falta.push(DICA[c].replace(':', pede(c) === 4 ? ' (nota 4):' : ` (nota ${pede(c)} ou mais):`)));
      (conf || []).filter(c => !c.ok).forEach(c => falta.push(c.falta));
      const dados = { comp, ...(rubrica ? { rubrica } : {}) };
      if (minimo) {   // P2-8: resultado gravado em testes; não passou → 1 ou 2 aulas para rever (perguntas erradas e critério fraco da rubrica)
        const pl = placar(), r = PGP.aula(k).resp || [], rever = [];
        perguntas.forEach((q, i) => { if (r[i] != null && r[i] !== certaO(q) && q.dataset.url) rever.push({ url: q.dataset.url, tit: q.dataset.tit }); });
        fracos.forEach(c => { if (reforco[c]) rever.unshift(reforco[c]); });
        const dois = rever.filter((x, i) => rever.findIndex(y => y.url === x.url) === i).slice(0, 2);
        PGP.teste(idTeste, { estado: falta.length ? 'nao-aprovado' : 'aprovado', acertos: pl.acertos, total: perguntas.length, bpm: bpm || 0, ...(rubrica ? { rubrica } : {}) });
        ev('teste_modulo', { teste: idTeste, aprovado: falta.length ? 0 : 1, acertos: pl.acertos });
        if (!falta.length) PGP.atualizar(k, { ...dados, estado: 'dominada', bpm: bpm || undefined, tentou: '', via: 'teste' });
        else PGP.atualizar(k, { ...dados, estado: 'em-pratica', tentou: `<strong>Ainda não passou.</strong> Falta: ${falta.join('; ')}.${dois.length ? ` Antes de refazer, reveja ${dois.map(x => `<a href="${x.url}">${x.tit}</a>`).join(' e ')}.` : ''} <button type="button" class="aval-refazer">${aula.dataset.refazer || 'Refazer o teste'}</button>` });
        return mostrar();
      }
      if (!falta.length) { PGP.atualizar(k, { ...dados, estado: 'dominada', bpm: bpm || undefined, tentou: '' }); ev('competencia_dominada', { aula: k, comp, nivel, bpm: bpm || 0 }); }
      else PGP.atualizar(k, { ...dados, estado: 'em-pratica', tentou: `<strong>Quase lá.</strong> Para marcar como dominada: ${falta.join('; ')}. Continue praticando e registre de novo.` });
      mostrar();
    };
    if (form) form.onsubmit = e => {
      e.preventDefault();
      const f = new FormData(form), temRub = !!form.querySelector('.rubrica');
      const rubrica = temRub ? Object.fromEntries(PGP.criterios(nivel).map(c => [c, +(f.get('rub-' + c) || 0)])) : null;
      const conf = [...form.querySelectorAll('fieldset[data-confirma]')].map(fs => ({ ok: f.get(fs.dataset.confirma) === 'sim', falta: fs.dataset.falta }));
      registrar(+(f.get('bpm') || 0), rubrica, conf);
    };
    mostrar();
  }

  // ----- exportar / importar -----
  const box = document.querySelector('.progresso-levar');
  if (box) {
    const area = box.querySelector('textarea'), msg = box.querySelector('.pl-msg');
    box.querySelector('.pl-exportar').onclick = () => { area.value = PGP.exportar(); area.select(); try { navigator.clipboard.writeText(area.value); msg.textContent = 'Código copiado. Cole no outro aparelho, nesta mesma página.'; } catch (e) { msg.textContent = 'Copie o código acima e cole no outro aparelho.'; } };
    // P4-1 (11/12): também como arquivo (baixar e abrir), para guardar ou mandar para o celular
    const bts = box.querySelector('.pl-importar').parentNode;
    bts.insertAdjacentHTML('beforeend', ' <button type="button" class="btn btn-linha pl-baixar">Baixar arquivo</button> <label class="btn btn-linha pl-abrir">Abrir arquivo<input type="file" accept=".json,application/json,text/plain" hidden></label>');
    box.querySelector('.pl-baixar').onclick = () => { const b = new Blob([JSON.stringify(PGP.todasBruto(), null, 1)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = `progresso-ponto-grave-${new Date().toISOString().slice(0, 10)}.json`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      msg.textContent = 'Arquivo baixado. No outro aparelho, abra esta página e toque em "Abrir arquivo".'; PGP.ev('progresso_arquivo', { acao: 'baixar' }); };
    box.querySelector('.pl-abrir input').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { PGP.importar(t); msg.textContent = 'Progresso importado do arquivo. Recarregando…'; PGP.ev('progresso_arquivo', { acao: 'abrir' }); setTimeout(() => location.reload(), 600); })
      .catch(() => { msg.textContent = 'Esse arquivo não é um progresso da Ponto Grave.'; }); };
    box.querySelector('.pl-importar').onclick = () => { try { PGP.importar(area.value); msg.textContent = 'Progresso importado. Recarregando…'; setTimeout(() => location.reload(), 600); } catch (e) { msg.textContent = 'Esse código não funcionou. Confira se copiou inteiro.'; } };
  }
})();
