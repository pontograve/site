// 03/12: lição 1 (Comece no baixo): versão enxuta do "Conheça o seu baixo" da home.
// Foto com as partes numeradas (toque = explicação) e as 4 cordas que tocam soltas (amostras do "Ouvir").
(() => {
  const el = document.getElementById('baixo-partes'); if (!el) return;
  const PARTES = {
    cordas: { t: 'Cordas', p: 'Da mais grossa para a mais fina: Mi, Lá, Ré e Sol. Toque nos nomes para ouvir cada corda solta.' },
    tarraxas: { t: 'Tarraxas', x: 2045, y: 175, bx: 2045, by: 70, p: 'Giram para esticar ou soltar a corda. É aqui que você afina.' },
    pestana: { t: 'Pestana', x: 1934, y: 412, bx: 1934, by: 530, p: 'Onde as cordas apoiam no fim do braço. A corda solta (casa 0) vibra daqui até a ponte.' },
    trastes: { t: 'Trastes e casas', x: 1555, y: 418, bx: 1555, by: 530, p: 'As barrinhas de metal são os trastes. O espaço entre dois trastes é uma casa: cada casa sobe meio tom.' },
    captadores: { t: 'Captador', x: 470, y: 262, bx: 470, by: 150, p: 'Transforma a vibração da corda em som elétrico, que vai para o amplificador.' },
    ponte: { t: 'Ponte', x: 135, y: 280, bx: 135, by: 165, p: 'Segura as cordas no corpo do baixo.' },
    controles: { t: 'Volume e tom', x: 345, y: 612, bx: 470, by: 600, p: 'Volume: o quanto de som sai. Tom: girando para baixo, o som fica mais escuro.' },
  };
  const CORDAS = [
    { n: 'Mi', m: 28, y0: 304, y1: 322, w: 5 }, { n: 'Lá', m: 33, y0: 346, y1: 350, w: 4.4 },
    { n: 'Ré', m: 38, y0: 388, y1: 378, w: 3.8 }, { n: 'Sol', m: 43, y0: 431, y1: 404, w: 3.2 },
  ];
  const ROT_Y = [262, 318, 374, 430], R = 46;
  el.innerHTML = `<svg class="bp-svg" viewBox="-210 -10 2630 762" role="img" aria-label="Contrabaixo com as partes marcadas">
    <image href="/assets/img/home/baixo-anatomia.webp?v=4" x="0" y="0" width="2400" height="742"/>
    ${CORDAS.map((c, i) => `<g class="bp-corda" data-c="${i}" role="button" tabindex="0" aria-label="Ouvir a corda ${c.n}">
      <polyline points="165,${c.y0} 1934,${c.y1}" fill="none" stroke="transparent" stroke-width="34" pointer-events="stroke"/>
      <polyline class="bp-linha" points="165,${c.y0} 1934,${c.y1}" fill="none" stroke="#F2E6CC" stroke-width="${c.w}"/>
      <line x1="-48" y1="${ROT_Y[i]}" x2="78" y2="${c.y0}" stroke="#E2B45E" stroke-width="2" opacity=".6"/>
      <rect x="-200" y="${ROT_Y[i] - 30}" width="160" height="60" rx="30"/><text x="-124" y="${ROT_Y[i] + 13}" text-anchor="middle">${c.n}</text></g>`).join('')}
    ${Object.entries(PARTES).filter(([k]) => k !== 'cordas').map(([k, v], i) => `<g class="bp-ponto" data-p="${k}" role="button" tabindex="0" aria-label="${v.t}">
      <line x1="${v.bx}" y1="${v.by}" x2="${v.x}" y2="${v.y}" stroke="#E2B45E" stroke-width="2.6" stroke-dasharray="5 7"/>
      <circle cx="${v.bx}" cy="${v.by}" r="${R}"/><text x="${v.bx}" y="${v.by + 14}" text-anchor="middle">${i + 1}</text></g>`).join('')}
  </svg><div class="bp-info" aria-live="polite"></div>`;
  const info = el.querySelector('.bp-info');
  const mostrar = (k, titulo) => {
    el.querySelectorAll('.bp-ponto').forEach(p => p.classList.toggle('on', p.dataset.p === k));
    info.innerHTML = `<strong>${titulo || PARTES[k].t}</strong> ${PARTES[k].p}`;
  };
  mostrar('cordas');
  let ctx; const bufs = {};
  const tocar = async c => {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
    const url = `/assets/audio/tab/eletrico_${c.m}.mp3`;
    try { bufs[url] = bufs[url] || await fetch(url).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)); } catch (e) { return; }
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bufs[url];
    g.gain.setValueAtTime(1, ctx.currentTime + 1.4); g.gain.linearRampToValueAtTime(.0001, ctx.currentTime + 1.6);
    s.connect(g).connect(ctx.destination); s.start(); s.stop(ctx.currentTime + 1.7);
  };
  const acao = alvo => {
    const p = alvo.closest('.bp-ponto'); if (p) return mostrar(p.dataset.p);
    const g = alvo.closest('.bp-corda'); if (!g) return;
    const c = CORDAS[+g.dataset.c]; tocar(c); mostrar('cordas', `Corda ${c.n}.`);
    el.querySelectorAll('.bp-corda').forEach(x => x.classList.toggle('on', x === g));
    const l = g.querySelector('.bp-linha'); l.classList.remove('vibra'); void l.getBBox(); l.classList.add('vibra');
    if (window.gtag) gtag('event', 'licao1_corda', { corda: c.n });
  };
  el.addEventListener('click', e => acao(e.target));
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); acao(e.target); } });
})();
