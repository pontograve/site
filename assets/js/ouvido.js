/* Ponto Grave · treino de ouvido (Fase 5, 07/12/2026). <div class="ouvido" data-modo="...">
   mm = acorde maior ou menor; grau = depois do I, o segundo acorde é IV ou V (piano real, VCSL, CC0). Meta: 8 de 10.
   P2-3 (11/12), com som de baixo (amostras do "Ouvir", /assets/audio/tab/eletrico_*.mp3):
   dir = a 2ª nota sobe, desce ou repete (meta 8 de 10); int = da tônica para a terça, a quinta ou a oitava (meta 8 de 10);
   linha = ditado de 4 notas (T, 3, 5 ou 8 em tom maior), 4 linhas, 2 tentativas por linha (meta 3 de 4). */
(() => {
  const caixas = document.querySelectorAll('.ouvido');
  const PIANO = { 53: 'piano_F3', 57: 'piano_A3', 59: 'piano_B3', 65: 'piano_F4' }, bufs = {};
  const BAIXO = '/assets/audio/tab/eletrico_', NOMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  let ctx;
  const buf = url => bufs[url] ? Promise.resolve(bufs[url]) : fetch(url).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => (bufs[url] = b));
  const carregarPiano = () => Promise.all(Object.values(PIANO).map(n => buf(`/assets/audio/jazz/${n}.mp3`)));
  const carregarBaixo = ms => Promise.all([...new Set(ms)].map(m => buf(`${BAIXO}${m}.mp3`)));
  function nota(m, t, dur, v = .25) {
    const base = Object.keys(PIANO).map(Number).reduce((a, x) => Math.abs(x - m) < Math.abs(a - m) ? x : a);
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bufs[`/assets/audio/jazz/${PIANO[base]}.mp3`]; s.playbackRate.value = Math.pow(2, (m - base) / 12);
    g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(.0001, t + dur + .2);
    s.connect(g).connect(saida || ctx.destination); s.start(t); s.stop(t + dur + .3);
  }
  function baixo(m, t, dur) {   // amostra do baixo elétrico na própria altura (há uma gravação por semitom, de 26 a 62)
    const b = bufs[`${BAIXO}${m}.mp3`]; if (!b) return;
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b;
    g.gain.setValueAtTime(1, t); g.gain.setValueAtTime(1, t + dur); g.gain.linearRampToValueAtTime(.0001, t + dur + .08);
    s.connect(g).connect(saida || ctx.destination); s.start(t); s.stop(t + dur + .1);
  }
  // Lote D (28/12): cada rodada toca num canal próprio; calar() corta a anterior (responder cedo ou ouvir de novo não sobrepõe os sons)
  let saida = null; const calar = () => { if (saida) { const v = saida; v.gain.setTargetAtTime(0, ctx.currentTime, .02); setTimeout(() => v.disconnect(), 200); } saida = ctx.createGain(); saida.connect(ctx.destination); };
  const triade = (r, menor) => [r, r + (menor ? 3 : 4), r + 7];
  const acorde = (r, menor, t, dur) => { triade(r, menor).forEach(n => nota(n, t, dur)); nota(r - 12, t, dur, .3); };
  const GRAU = { T: 0, 3: 4, 5: 7, 8: 12 }, GRAUS = ['T', '3', '5', '8'], NOME_G = { T: 'tônica', 3: 'terça', 5: 'quinta', 8: 'oitava' };
  const DEG = { I: [0, false], IV: [5, false], V: [7, false], vi: [-3, true] }, ALVOS = { func: ['I', 'IV', 'V'], grau4: ['I', 'IV', 'V', 'vi'] };
  const FRASES = [['I', 'IV', 'V', 'I'], ['I', 'V', 'IV', 'I'], ['I', 'IV', 'V', 'vi'], ['I', 'vi', 'IV', 'V']];
  const TXT = {
    mm: ['O acorde é maior ou menor?', ['Maior', 'Menor'], 10, 8],
    grau: ['Depois do I, o segundo acorde é o IV ou o V?', ['IV', 'V'], 10, 8],
    dir: ['A segunda nota sobe, desce ou é a mesma?', ['Sobe', 'Desce', 'Mesma nota'], 10, 8],
    // Lote B (28/12): Iniciante. mt = distância entre 2 notas do baixo; ton = o aluno procura no baixo a tônica do acorde e responde o nome
    mt: ['Meio tom ou um tom?', ['Meio tom', 'Um tom'], 10, 8],
    ton: ['Ache no baixo a tônica deste acorde. Que nota é?', ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá'], 5, 4],
    // Lote D (28/12): rs = a mesma linha de baixo com colcheias retas ou com swing; amc = o piano repete Am ou C e o aluno toca a pentatônica por cima
    rs: ['A linha está reta ou com swing?', ['Reta', 'Com swing'], 10, 8],
    amc: ['Am ou C? Toque a escala por cima e responda.', ['Am (menor)', 'C (maior)'], 5, 4],
    int: ['Da tônica, a segunda nota é a terça, a quinta ou a oitava?', ['Terça', 'Quinta', 'Oitava'], 10, 8],
    // P5-5 (23/12): I – IV – V – I mostra o tom; depois vem o acorde (func, grau4) ou, sem apresentação, uma frase de 4 acordes (cad)
    func: ['Depois da cadência, o último acorde é tônica, subdominante ou dominante?', ['Tônica (I)', 'Subdominante (IV)', 'Dominante (V)'], 10, 8],
    grau4: ['Depois da cadência, qual é o último acorde?', ['I', 'IV', 'V', 'vi'], 10, 8],
    cad: ['Como a frase termina?', ['V – I', 'IV – I', 'V – vi', 'Para no V'], 10, 8],
    linha: ['Ditado: a 1ª nota é a tônica. Quais são as outras 3?', GRAUS, 4, 3] };
  // Lote C (28/12): o teste de nível toca os mesmos sons. spec = { baixo: [notas midi] } ou { graus: ['I', …], raiz }
  window.PGOuvido = { tocar: async spec => { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
    if (spec.baixo) { await carregarBaixo(spec.baixo); calar(); const t = ctx.currentTime + .05; spec.baixo.forEach((m, k) => baixo(m, t + k * .7, .6)); }
    else { await carregarPiano(); calar(); const t = ctx.currentTime + .05, f = spec.graus.length - 1; spec.graus.forEach((g, k) => acorde(spec.raiz + DEG[g][0], DEG[g][1], k === f ? t + f * .55 + .5 : t + k * .55, k === f ? 1.5 : .45)); } } };
  caixas.forEach(cx => {
    const modo = TXT[cx.dataset.modo] ? cx.dataset.modo : 'mm', [tit, OPC, RODADAS, META] = TXT[modo], linha = modo === 'linha', dePiano = ['amc', 'ton', 'mm', 'grau', 'func', 'grau4', 'cad'].includes(modo);
    cx.innerHTML = `<p class="ov-tit">${tit}</p>
      ${linha ? '<div class="ov-slots" aria-live="polite"></div>' : ''}
      <div class="ov-bts"><button type="button" class="btn btn-ouro ov-ouvir">▶ Começar</button>${OPC.map((o, i) => `<button type="button" class="btn btn-linha ov-r" data-i="${i}" disabled>${o}</button>`).join('')}${linha ? '<button type="button" class="btn btn-linha ov-apagar" disabled>Apagar</button>' : ''}</div>
      <p class="ov-placar" aria-live="polite">${RODADAS} ${linha ? 'linhas' : 'rodadas'}. Meta: ${META} ${linha ? 'certas (2 tentativas por linha)' : 'certas'}.</p>`;
    const ouvir = cx.querySelector('.ov-ouvir'), rs = [...cx.querySelectorAll('.ov-r')], placar = cx.querySelector('.ov-placar');
    const slots = cx.querySelector('.ov-slots'), apagar = cx.querySelector('.ov-apagar');
    let rodada = 0, certas = 0, atual = null, raiz = 60, seq = [], resp = [], tent = 0, ultima = -1, bpmRs = 90;
    const pintaSlots = () => { if (slots) slots.innerHTML = ['T', 0, 1, 2].map((s, k) => `<span class="ov-slot${k ? '' : ' fixo'}">${k ? (resp[k - 1] || '?') : 'T'}</span>`).join(''); };
    const tocar = () => { calar();
      const t = ctx.currentTime + .05;
      const grau = (g, q, d) => acorde(raiz + DEG[g][0], DEG[g][1], q, d);
      if (ALVOS[modo]) { ['I', 'IV', 'V', 'I'].forEach((g, k) => grau(g, t + k * .55, .45)); grau(ALVOS[modo][atual], t + 2.7, 1.5); }
      else if (modo === 'cad') FRASES[atual].forEach((g, k) => grau(g, t + k * .9, k === 3 ? 1.6 : .8));
      else if (modo === 'ton') { acorde(raiz, [1, 2, 5].includes(atual), t, 2.4); acorde(raiz, [1, 2, 5].includes(atual), t + 2.6, 3); }
      else if (modo === 'amc') [0, 1, 2, 3].forEach(k => acorde(atual ? 60 : 57, !atual, t + k * 3, 2.8));
      else if (modo === 'rs') seq.forEach((m, k) => { const b = 60 / bpmRs, meio = k % 2 ? (atual ? 2 / 3 : .5) : 0; baixo(m, t + (Math.floor(k / 2) + meio) * b, (k % 2 ? (atual ? 1 / 3 : .5) : atual ? 2 / 3 : .5) * b * .9); });
      else if (modo === 'grau') { acorde(raiz, false, t, .9); acorde(raiz + (atual ? 7 : 5), false, t + 1.1, .9); }
      else if (modo === 'mm') { triade(raiz, atual).forEach((n, k) => nota(n, t + k * .35, .4)); acorde(raiz, atual, t + 1.2, 1.2); }
      else seq.forEach((m, k) => baixo(m, t + k * .7, .6));
    };
    const fim = () => {
      placar.innerHTML = `<strong>${certas} de ${RODADAS}.</strong> ${certas >= META ? 'Passou! Seu ouvido já reconhece a diferença.' : `Ainda não chegou em ${META}. Repita amanhã: o ouvido melhora com poucos minutos por dia.`}`;
      ouvir.textContent = '▶ Jogar de novo'; atual = null; rs.forEach(b => b.disabled = true); if (apagar) apagar.disabled = true;
      if (window.PGP) PGP.ev('treino_ouvido', { modo, certas }); else if (window.gtag) gtag('event', 'treino_ouvido', { modo, certas });
      // P3-3: grava a nota na aula da página (todos os treinos da página passaram = aula dominada)
      const av = document.querySelector('.aula-aval[data-aula]');
      if (window.PGP && av) { const modos = [...document.querySelectorAll('.ouvido, .cifrar')].map(c => c.dataset.modo), req = av.dataset.treino ? { ...JSON.parse(av.dataset.treino), perguntas: document.querySelectorAll('.quiz-q').length } : cx.dataset.so ? { so: true } : null, r = PGP.ouvido(av.dataset.aula, modo, certas, RODADAS, META, modos, req);
        const falta = modos.filter(m => !(r.ouvido[m] || {}).passou).length;
        placar.insertAdjacentHTML('beforeend', ` <span class="ov-reg">Registrado na aula${r.estado === 'dominada' ? ': <b>aula dominada</b>.' : falta && !(req && req.so) ? ` (falta${falta > 1 ? 'm' : ''} ${falta} treino${falta > 1 ? 's' : ''} desta página).` : req ? '. Veja o que falta no fim da página.' : '.'}</span>`);
        document.dispatchEvent(new CustomEvent('pg-progresso')); }
    };
    const nova = async () => {
      if (modo === 'dir') { raiz = 38 + Math.floor(Math.random() * 8); atual = Math.floor(Math.random() * 3);
        const salto = [2, 3, 4, 5, 7][Math.floor(Math.random() * 5)]; seq = [raiz, atual === 2 ? raiz : atual === 0 ? raiz + salto : raiz - salto]; }
      else if (modo === 'int') { raiz = 36 + Math.floor(Math.random() * 8); atual = Math.floor(Math.random() * 3); seq = [raiz, raiz + [4, 7, 12][atual]]; }
      else if (modo === 'rs') { raiz = 31 + Math.floor(Math.random() * 7); atual = Math.floor(Math.random() * 2); bpmRs = 80 + Math.floor(Math.random() * 5) * 10; seq = [0, 0, 7, 7, 9, 9, 7, 7, 0, 0, 7, 7, 9, 9, 7, 7].map(x => raiz + x); }
      else if (modo === 'amc') atual = Math.floor(Math.random() * 2);
      else if (modo === 'mt') { raiz = 36 + Math.floor(Math.random() * 8); atual = Math.floor(Math.random() * 2); seq = [raiz, raiz + 1 + atual]; }
      else if (modo === 'ton') { let q; do { q = Math.floor(Math.random() * 6); } while (q === ultima); ultima = atual = q; raiz = [60, 62, 64, 53, 55, 57][q]; }
      else if (linha) { raiz = 36 + Math.floor(Math.random() * 8);
        do { atual = ['T', ...[0, 1, 2].map(() => GRAUS[Math.floor(Math.random() * 4)])]; } while (new Set(atual).size < 3);
        seq = atual.map(g => raiz + GRAU[g]); resp = []; tent = 0; pintaSlots(); }
      else { raiz = 55 + Math.floor(Math.random() * 7); atual = dePiano && OPC.length > 2 ? Math.floor(Math.random() * OPC.length) : Math.random() < .5 ? 0 : 1; }
      if (seq.length && !dePiano) await carregarBaixo(seq);
      rs.forEach(b => b.disabled = false); if (apagar) apagar.disabled = true; tocar();
    };
    ouvir.onclick = async () => {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
      ouvir.disabled = true;
      try { if (dePiano) await carregarPiano(); else await carregarBaixo([]); }   // o baixo carrega só as notas de cada rodada (em nova)
      catch (e) { placar.textContent = 'Não deu para carregar o som. Confira a internet e tente de novo.'; ouvir.disabled = false; return; }
      ouvir.disabled = false;
      if (atual === null || rodada >= RODADAS) { rodada = 0; certas = 0; ouvir.textContent = '↻ Ouvir de novo'; placar.textContent = `${linha ? 'Linha' : 'Rodada'} 1 de ${RODADAS}`; nova(); } else tocar();
    };
    const proxima = msg => { calar(); rodada++; rs.forEach(x => x.disabled = true); if (apagar) apagar.disabled = true;
      if (rodada >= RODADAS) return fim();
      placar.textContent = `${msg} ${linha ? 'Linha' : 'Rodada'} ${rodada + 1} de ${RODADAS} · ${certas} certa${certas === 1 ? '' : 's'}`; setTimeout(nova, linha ? 2600 : 900); };
    if (apagar) apagar.onclick = () => { resp.pop(); pintaSlots(); apagar.disabled = !resp.length; };
    rs.forEach(b => b.onclick = () => {
      if (atual === null) return;
      if (!linha) { const ok = +b.dataset.i === atual; if (ok) certas++; return proxima(ok ? 'Certo!' : `Era ${OPC[atual]}.`); }
      // ditado: escolhe as notas 2, 3 e 4; com as 3 escolhidas, confere
      resp.push(GRAUS[+b.dataset.i]); pintaSlots(); apagar.disabled = false;
      if (resp.length < 3) return;
      const ok = resp.every((g, k) => g === atual[k + 1]); tent++;
      const nomes = seq.map(m => NOMES[m % 12]).join(' – '), certo = `Era ${atual.join(' – ')} (${nomes}).`;
      if (ok) { certas++; return proxima(`Certo! ${atual.join(' – ')} = ${nomes}.`); }
      if (tent < 2) { resp = []; pintaSlots(); apagar.disabled = true; placar.textContent = `Ainda não. Ouça de novo (▶) e tente mais uma vez. Linha ${rodada + 1} de ${RODADAS}.`; setTimeout(tocar, 400); return; }
      resp = atual.slice(1); pintaSlots(); proxima(certo);
    });
    pintaSlots();
  });
})();
