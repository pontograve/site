/* Ponto Grave · treino de ouvido (Fase 5, 07/12/2026). <div class="ouvido" data-modo="mm|grau">: 10 rodadas com piano real (VCSL, CC0).
   mm = acorde maior ou menor; grau = depois do I, o segundo acorde é IV ou V. Meta: 8 de 10. */
(() => {
  const caixas = document.querySelectorAll('.ouvido'); if (!caixas.length) return;
  const PIANO = { 53: 'piano_F3', 57: 'piano_A3', 59: 'piano_B3', 65: 'piano_F4' }, bufs = {};
  let ctx;
  const carregar = () => Promise.all(Object.values(PIANO).map(n => bufs[n] ? 0 : fetch(`/assets/audio/jazz/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => (bufs[n] = b))));
  function nota(m, t, dur, v = .25) {
    const base = Object.keys(PIANO).map(Number).reduce((a, x) => Math.abs(x - m) < Math.abs(a - m) ? x : a);
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bufs[PIANO[base]]; s.playbackRate.value = Math.pow(2, (m - base) / 12);
    g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(.0001, t + dur + .2);
    s.connect(g).connect(ctx.destination); s.start(t); s.stop(t + dur + .3);
  }
  const triade = (r, menor) => [r, r + (menor ? 3 : 4), r + 7];
  const acorde = (r, menor, t, dur) => { triade(r, menor).forEach(n => nota(n, t, dur)); nota(r - 12, t, dur, .3); };
  caixas.forEach(cx => {
    const modo = cx.dataset.modo, OPC = modo === 'grau' ? ['IV', 'V'] : ['Maior', 'Menor'];
    cx.innerHTML = `<p class="ov-tit">${modo === 'grau' ? 'Depois do I, o segundo acorde é o IV ou o V?' : 'O acorde é maior ou menor?'}</p>
      <div class="ov-bts"><button type="button" class="btn btn-ouro ov-ouvir">▶ Começar</button>${OPC.map((o, i) => `<button type="button" class="btn btn-linha ov-r" data-i="${i}" disabled>${o}</button>`).join('')}</div>
      <p class="ov-placar" aria-live="polite">10 rodadas. Meta: 8 certas.</p>`;
    const ouvir = cx.querySelector('.ov-ouvir'), rs = [...cx.querySelectorAll('.ov-r')], placar = cx.querySelector('.ov-placar');
    let rodada = 0, certas = 0, atual = null, raiz = 60;
    const tocar = () => {
      const t = ctx.currentTime + .05;
      if (modo === 'grau') { acorde(raiz, false, t, .9); acorde(raiz + (atual ? 7 : 5), false, t + 1.1, .9); }
      else { triade(raiz, atual).forEach((n, k) => nota(n, t + k * .35, .4)); acorde(raiz, atual, t + 1.2, 1.2); }
    };
    const nova = () => { raiz = 55 + Math.floor(Math.random() * 7); atual = Math.random() < .5 ? 0 : 1; rs.forEach(b => b.disabled = false); tocar(); };
    ouvir.onclick = async () => {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
      ouvir.disabled = true; await carregar(); ouvir.disabled = false;
      if (atual === null || rodada >= 10) { rodada = 0; certas = 0; ouvir.textContent = '↻ Ouvir de novo'; placar.textContent = 'Rodada 1 de 10'; nova(); } else tocar();
    };
    rs.forEach(b => b.onclick = () => {
      if (atual === null) return;
      const ok = +b.dataset.i === atual; if (ok) certas++; rodada++;
      rs.forEach(x => x.disabled = true);
      if (rodada >= 10) {
        placar.innerHTML = `<strong>${certas} de 10.</strong> ${certas >= 8 ? 'Passou! Seu ouvido já reconhece a diferença.' : 'Ainda não chegou em 8. Repita amanhã: o ouvido melhora com poucos minutos por dia.'}`;
        ouvir.textContent = '▶ Jogar de novo'; atual = null;
        if (window.PGP) PGP.ev('treino_ouvido', { modo, certas });
        else if (window.gtag) gtag('event', 'treino_ouvido', { modo, certas });
      } else { placar.textContent = `${ok ? 'Certo!' : `Era ${OPC[atual]}.`} Rodada ${rodada + 1} de 10 · ${certas} certa${certas === 1 ? "" : "s"}`; setTimeout(nova, 900); }
    });
  });
})();
