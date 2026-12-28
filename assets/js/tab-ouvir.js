/* Ponto Grave · botão "Ouvir" nas tablaturas do blog (24/11/2026).
   Lê a tablatura do próprio texto e toca com amostras reais de baixo (licença CC0, em /assets/audio/tab/). */
(() => {
  if (window.__pgTabOuvir) return; window.__pgTabOuvir = true;   // 03/12: a página pode incluir o script mais de uma vez
  const caixas = document.querySelectorAll('.tab-ouvir');
  if (!caixas.length) return;
  // P4-3 (11/12): tela acesa enquanto toca (Wake Lock, onde existir) e barra de espaço = tocar/pausar o último player usado (ou o 1º visível)
  let trava = null, ultimoBtn = null, tocando = 0;
  const acesa = async liga => { tocando = Math.max(0, tocando + (liga ? 1 : -1));
    try { if (tocando && !trava && navigator.wakeLock) { trava = await navigator.wakeLock.request('screen'); trava.addEventListener('release', () => { trava = null; }); }
      else if (!tocando && trava) { await trava.release(); trava = null; } } catch (e) {} };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && tocando && !trava) { tocando--; acesa(true); } });
  document.addEventListener('keydown', e => {
    if (e.code !== 'Space' && e.key !== ' ') return;
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT|BUTTON|A|SUMMARY|AUDIO|VIDEO)$/.test((e.target || {}).tagName || '') || (e.target && e.target.isContentEditable)) return;
    const bts = [...document.querySelectorAll('.tab-ouvir .tb-play')]; if (!bts.length) return;
    const vis = b => { const r = b.closest('.tab-ouvir').getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
    const b = ultimoBtn || bts.find(vis) || (bts.length === 1 && bts[0]); if (!b) return;
    e.preventDefault(); b.click(); });
  const SONS = { eletrico: 'Elétrico (dedo)', jazz: 'Jazz Bass', flat: 'Flatwound', palheta: 'Palheta', palm: 'Palheta + palm mute' };
  const ABERTA = { B: 23, E: 28, A: 33, D: 38, G: 43, C: 48 };
  const cordasDe = ns => 'CGDAEB'.split('').filter(c => 'GDAE'.includes(c) || ns.some(n => n.corda === c || (c === 'B' && n.corda === 'C')));   // P5-2 (22/12): 5 e 6 cordas só quando a tablatura usa (corda Dó = baixo de 6, mostra a Si também)
  const BASE = '/assets/audio/tab/';
  let ctx, MAPA = null, ativo = null, bus = null;
  // 03/12: todo som passa por um 'bus'; ao parar, o bus é cortado e as notas já agendadas somem na hora
  const saidaBus = () => { if (!bus) { bus = ctx.createGain(); bus.connect(ctx.destination); } return bus; };
  const cortar = () => { if (!bus) return; const b = bus; bus = null; b.gain.setValueAtTime(b.gain.value, ctx.currentTime); b.gain.linearRampToValueAtTime(0, ctx.currentTime + .03); setTimeout(() => b.disconnect(), 80); }; const bufs = {};
  const mapa = () => MAPA ? Promise.resolve(MAPA) : fetch(BASE + 'mapa.json').then(r => r.json()).then(m => (MAPA = m));
  const perto = (l, m) => l.reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a);
  const carregar = url => bufs[url] ? Promise.resolve(bufs[url]) : fetch(url).then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => (bufs[url] = b));
  function amostra(som, e) {
    const set = e.slap ? e.slap : (e.ghost || e.x) && som === 'eletrico' ? 'ghost' : som;
    const base = perto(MAPA[set], e.midi); return [base, `${BASE}${set}_${base}.mp3`];
  }
  function tocarNota(t, som, e, dur, vol = 1) {   // P2-2: vol = volume da linha ([suave] no player)
    const [base, url] = amostra(som, e), b = bufs[url]; if (!b) return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b; s.playbackRate.value = Math.pow(2, (e.midi - base) / 12);
    const leve = e.ghost || e.x, fimAm = b.duration / s.playbackRate.value - .08;   // 10/12: nota longa soa até a gravação acabar (antes parava em 1,6 s)
    const d = e.slap ? Math.min(dur, e.x ? .12 : .9) : leve ? (som === 'eletrico' ? .25 : .07) : som === 'palm' ? .22 : Math.max(.1, Math.min(dur - .03, fimAm));
    const v = (e.slap ? (e.x ? .5 : 1) : leve ? (som === 'eletrico' ? .8 : .22) : 1) * vol;
    g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + d); g.gain.linearRampToValueAtTime(.0001, t + d + .06);
    s.connect(g).connect(saidaBus()); s.start(t); s.stop(t + d + .1);
  }
  // 03/12: bateria simples para tocar junto (trilha Comece no baixo): bumbo no 1 e 3, caixa no 2 e 4, chimbal nas colcheias
  let ruido = null;
  // P5-5 (23/12): 'so' (compassos ímpares) = 'bumbo', 'caixa' ou 'nada' neste tempo; 'curto' = tempo de colcheia, sem chimbal no meio
  function bateria(t, k, b, doze, so, curto, suingue) {   // P2-2 (10/12): doze = 12/8, chimbal nas 3 colcheias de cada tempo
    if (!ruido) { ruido = ctx.createBuffer(1, ctx.sampleRate * .3, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const rf = (q, tipo, f, v, dur) => { const s = ctx.createBufferSource(), fi = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = ruido; fi.type = tipo; fi.frequency.value = f; g.gain.setValueAtTime(v, q); g.gain.exponentialRampToValueAtTime(.001, q + dur); s.connect(fi).connect(g).connect(saidaBus()); s.start(q); s.stop(q + dur + .02); };
    if (so === 'nada') { /* só o chimbal */ } else if (so ? so === 'bumbo' : k % 2 === 0) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + .12); g.gain.setValueAtTime(.6, t); g.gain.exponentialRampToValueAtTime(.001, t + .28); o.connect(g).connect(saidaBus()); o.start(t); o.stop(t + .3); }
    else rf(t, 'bandpass', 1800, .28, .15);
    rf(t, 'highpass', 7000, .07, .04); if (doze) { rf(t + b / 3, 'highpass', 7000, .04, .04); rf(t + 2 * b / 3, 'highpass', 7000, .05, .04); } else if (!curto) rf(t + b * (suingue ? 2 / 3 : 1 / 2), 'highpass', 7000, .045, .04);
  }
  function clique(t, forte) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = forte ? 1500 : 1000; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .04); o.connect(g).connect(saidaBus()); o.start(t); o.stop(t + .05); }

  // Lê a tablatura: linhas de corda (G|, D|, A|, E|, B|), contagem opcional (1 e 2 e…) e linha de slap (T/P)
  function ler(texto) {
    const L = texto.replace(/\r/g, '').split('\n');
    const cordas = L.map((l, i) => [l, i]).filter(([l]) => /^[CGDAEB]\|/.test(l));
    const cont = L.find(l => /^[\s|]+\(?1\)?(\s|\||$)/.test(l) && !/\((?![1-9e&a]\))/.test(l));   // P2-2: '(e)', '(&)', '(a)' também são pausa; 03/12: '1 2 3 4 (dedos)' não é contagem; 09/12: aceita '|' na contagem; 10/12: '(3)' = pausa no tempo 3
    const slapL = L.find(l => /^\s+[TP](\s+[TP])+\s*$/.test(l));
    const notas = [], pausas = [];
    for (const [l, li] of cordas) for (let c = 2; c < l.length; c++) {
      const ch = l[c];
      if (/\d/.test(ch) && !/\d/.test(l[c - 1])) { const n = /\d/.test(l[c + 1]) ? +(ch + l[c + 1]) : +ch; notas.push({ col: c, linha: li, corda: l[0], casa: n, midi: ABERTA[l[0]] + n }); }
      else if (ch === 'x' || ch === 'g') { let p = 0; for (let k = c - 1; k > 1; k--) if (/\d/.test(l[k])) { p = +(/\d/.test(l[k - 1]) ? l[k - 1] + l[k] : l[k]); break; } notas.push({ col: c, linha: li, corda: l[0], casa: p, midi: ABERTA[l[0]] + p, x: ch === 'x', ghost: ch === 'g' }); }
    }
    // slap: T = polegar, P = pop, tocados com as gravações reais de slap (BMC, CC BY 3.0)
    if (slapL) notas.forEach(n => { const k = slapL[n.col] || slapL[n.col - 1] || slapL[n.col + 1]; if (k === 'T') n.slap = 'thumb'; else if (k === 'P') n.slap = 'pop'; });
    let tempos, contagem, tempoCifra;   // tempo (em batidas) de cada coluna
    if (cont) {
      const toks = []; for (const m of cont.matchAll(/[^\s|]+/g)) toks.push({ col: m.index, t: m[0] });
      let batida = -1, dentro = [];
      const grupos = [];
      toks.forEach(k => { k.pausa = /^\(.*\)$/.test(k.t); if (/^[1-9]$/.test(k.t.replace(/[()]/g, ''))) { dentro = [k]; grupos.push(dentro); } else if (dentro.length) dentro.push(k); });
      // 10/12 (P2-1): contagem entre parênteses = pausa: a nota anterior para ali (a nota em si não cai nesse tempo)
      const pos = []; grupos.forEach((g, bi) => g.forEach((k, j) => (k.pausa ? pausas : pos).push(k.pausa ? bi + j / g.length : { col: k.col, tempo: bi + j / g.length })));
      // 09/12: cada coluna de nota pega o tempo mais próximo, mas sempre depois do anterior
      // (antes duas notas podiam cair no mesmo tempo quando a contagem estava 1 coluna deslocada)
      const ncols = [...new Set(notas.map(n => n.col))].sort((a, b) => a - b), mapa = new Map();
      let ult = -1;
      ncols.forEach((c, i) => {
        const resta = ncols.length - i - 1; let melhor = -1;
        for (let k = ult + 1; k < pos.length - resta; k++) if (melhor < 0 || Math.abs(pos[k].col - c) < Math.abs(pos[melhor].col - c)) melhor = k;
        if (melhor < 0) melhor = Math.min(pos.length - 1, ult + 1);
        mapa.set(c, pos[melhor].tempo); ult = melhor;
      });
      tempos = col => mapa.has(col) ? mapa.get(col) : pos.reduce((a, p) => Math.abs(p.col - col) < Math.abs(a.col - col) ? p : a, pos[0]).tempo;
      // B5-1 (23/12): acorde em cima de um tempo em pausa, '(1)', entra nesse tempo (antes ia para a contagem tocada mais próxima)
      const tds = grupos.flatMap((g, bi) => g.map((k, j) => ({ col: k.col, tempo: bi + j / g.length })));
      tempoCifra = col => mapa.has(col) ? mapa.get(col) : tds.reduce((a, p) => Math.abs(p.col - col) < Math.abs(a.col - col) ? p : a, tds[0]).tempo;
      var total = grupos.length; contagem = grupos.map((g, bi) => ({ tempo: bi, t: g[0].t, pausa: g[0].pausa }));
    } else {
      // sem contagem: uma nota por colcheia, da esquerda para a direita; se duas cordas dividem a mesma coluna
      // (desenho de escala), lê corda por corda, da mais grave para a mais aguda
      const cols = [...new Set(notas.map(n => n.col))].sort((a, b) => a - b);
      if (cols.length < notas.length) {
        const ordem = notas.slice().sort((a, b) => b.linha - a.linha || a.col - b.col);
        ordem.forEach((n, i) => n.tempo = i / 2);
        return { notas, total: Math.ceil(ordem.length / 2), cifras: [], pausas: [], contagem: [], linhas: cordas.map(([, i]) => i) };   // 11/12: sem cifras o modo palco quebrava (lição 2 não tocava)
      }
      tempos = col => cols.indexOf(col) / 2; total = cols.length / 2;
    }
    notas.forEach(n => n.tempo = tempos(n.col));
    // cifras (linha com nomes de acorde, sem barras) viram rótulos no tempo certo
    const cifL = L.find(l => /^\s+[A-G][#b]?/.test(l) && !/\|/.test(l) && !/^\s+1(\s|$)/.test(l));
    const cifras = []; if (cifL) for (const m of cifL.matchAll(/\S+/g)) cifras.push({ nome: m[0], tempo: (tempoCifra || tempos)(m.index) });
    return { notas, total: Math.ceil(total), cifras, pausas, contagem: contagem || [], linhas: cordas.map(([, i]) => i) };
  }

  // Fase 4 (07/12): piano com amostras reais (VCSL Upright Piano, CC0), tríade da cifra
  const PIANO = { 53: 'piano_F3', 57: 'piano_A3', 59: 'piano_B3', 65: 'piano_F4' };
  // P5-5 (23/12): com "setimas: sim" no player, o piano toca também a 7ª (e a 5ª diminuta) da cifra; o padrão continua a tríade
  function acorde(t, nome, dur, sete) {
    const m = nome.match(/^([A-G])([#b]?)(m(?!aj))?/); if (!m) return;
    const f = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    const raiz = 52 + ((f - 4 + 24) % 12);   // de Mi3 a Ré#4
    const q = nome.split('/')[0], vol = sete ? .13 : .16;
    // 28/12: a tríade segue a cifra também sem "setimas": sus4 e sus2 sem terça, diminuto e m7(b5) com 5ª diminuta (o G7sus4 do lead sheet tocava o Si)
    const dim = /b5|dim|°|ø/.test(q), ter = /sus4/.test(q) ? 5 : /sus2/.test(q) ? 2 : m[3] || /dim|°|ø/.test(q) ? 3 : 4;
    [raiz, raiz + ter, raiz + (dim ? 6 : 7), ...(sete && /7/.test(q) ? [raiz + (/maj7/.test(q) ? 11 : 10)] : [])].forEach(n => {
      const base = Object.keys(PIANO).map(Number).reduce((a, x) => Math.abs(x - n) < Math.abs(a - n) ? x : a), b = bufs[`/assets/audio/jazz/${PIANO[base]}.mp3`]; if (!b) return;
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = Math.pow(2, (n - base) / 12);
      const d = Math.max(.3, dur - .05); g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + d); g.gain.linearRampToValueAtTime(.0001, t + d + .15);
      s.connect(g).connect(saidaBus()); s.start(t); s.stop(t + d + .2);
    });
  }
  // Lote D (28/12): "melodia: 76 74 …" no player = uma nota (midi) por compasso no piano, tocada nos tempos 1 e 3, acima dos acordes, com botão para desligar
  function cantar(t, n, dur) { const b = bufs['/assets/audio/jazz/piano_F4.mp3']; if (!b) return; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = Math.pow(2, (n - 65) / 12);
    const d = Math.max(.3, dur - .08); g.gain.setValueAtTime(.42, t); g.gain.setValueAtTime(.42, t + d); g.gain.linearRampToValueAtTime(.0001, t + d + .1); s.connect(g).connect(saidaBus()); s.start(t); s.stop(t + d + .15); }
  caixas.forEach(cx => {
    const MEL = (cx.dataset.melodia || '').split(' ').filter(Boolean).map(Number); let melodia = MEL.length > 0;
    // Fase 4 (07/12): várias linhas na mesma caixa (botões .troca-bt) e piano seguindo as cifras
    const pres = [...cx.querySelectorAll('pre')], todos = pres.map(p => ler(p.textContent));
    let pre = pres[0], dados = todos[0], pintar = () => {}, piano = cx.dataset.piano === '1';
    if (!dados.notas.length) return;
    // cada caractere vira um <span> para acender a nota que está tocando
    pres.forEach((pp, j) => { const linhas = pp.textContent.split('\n'); if (j) pp.hidden = true;
      pp.innerHTML = linhas.map(l => [...l].map((c, i) => `<span data-c="${i}">${c.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join('')).join('\n'); });
    const comBat = cx.dataset.bateria === '1'; let som = cx.dataset.som || 'eletrico', bpm = +cx.dataset.bpm || 80, lento = true, loop = comBat, met = !comBat, bat = comBat, timers = [];
    const temSlap = dados.notas.some(n => n.slap);
    const barra = document.createElement('div'); barra.className = 'tab-barra';
    barra.innerHTML = `<button class="tb-play" type="button" title="Tocar ou parar (barra de espaço)">▶ Ouvir</button>
      <button class="tb-vel sel" type="button" data-l="1">Devagar · ${Math.round(bpm * .7)} BPM</button><button class="tb-vel" type="button" data-l="0">No tempo · ${bpm} BPM</button>
      <button class="tb-loop${loop ? ' sel' : ''}" type="button">Repetir</button>${comBat ? '<button class="tb-bat sel" type="button">Bateria</button>' : ''}${piano ? '<button class="tb-piano sel" type="button">Piano</button>' : ''}${melodia ? '<button class="tb-mel sel" type="button">Melodia</button>' : ''}<button class="tb-met${met ? ' sel' : ''}" type="button">Metrônomo</button><button class="tb-24" type="button" aria-pressed="false" hidden>Só no 2 e 4</button>
      <select class="tb-som" aria-label="Som do baixo">${Object.entries(SONS).map(([k, v]) => `<option value="${k}"${k === som ? ' selected' : ''}>${v}</option>`).join('')}</select>
      <span class="tb-st"></span>${temSlap ? '<span class="tb-aviso">Slap: <a href="https://ccmixter.org/files/bmccosar/13742" target="_blank" rel="noopener">BMC slap bass samples</a>, Bruce H. McCosar, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a></span>' : ''}`;
    cx.appendChild(barra);
    const palco = comBat; let papel = null, cursor = null;
    const btn = barra.querySelector('.tb-play'), st = barra.querySelector('.tb-st');
    barra.querySelectorAll('.tb-vel').forEach(b => b.onclick = () => { lento = b.dataset.l === '1'; barra.querySelectorAll('.tb-vel').forEach(x => x.classList.toggle('sel', x === b)); });
    barra.querySelector('.tb-loop').onclick = e => { loop = !loop; e.target.classList.toggle('sel', loop); };
    if (comBat) barra.querySelector('.tb-bat').onclick = e => { bat = !bat; e.target.classList.toggle('sel', bat); };
    if (piano) barra.querySelector('.tb-piano').onclick = e => { piano = !piano; e.target.classList.toggle('sel', piano); };
    if (melodia) barra.querySelector('.tb-mel').onclick = e => { melodia = !melodia; e.target.classList.toggle('sel', melodia); };
    // Lote C (28/12): "Só no 2 e 4" aparece com o metrônomo ligado (compassos de 4 tempos) e cala a bateria, para o aluno sustentar o 1 e o 3 sozinho
    const quatro = !['3/4', '5/4', '7/8'].includes(cx.dataset.compasso), b24 = barra.querySelector('.tb-24'); let so24 = false, batAntes = bat;
    const muda24 = v => { if (v === so24) return; so24 = v; b24.classList.toggle('sel', v); b24.setAttribute('aria-pressed', v);
      if (comBat) { if (v) { batAntes = bat; bat = false; } else bat = batAntes; barra.querySelector('.tb-bat').classList.toggle('sel', bat); } };
    b24.hidden = !(met && quatro); b24.onclick = () => muda24(!so24);
    barra.querySelector('.tb-met').onclick = e => { met = !met; e.target.classList.toggle('sel', met); if (!met) muda24(false); b24.hidden = !(met && quatro); };
    barra.querySelector('.tb-som').onchange = e => { som = e.target.value; };
    // 03/12: braço desenhado com as notas da tablatura; a nota que toca acende (trilha Comece no baixo)
    let braco = null;
    if (cx.dataset.braco === '1') {
      const TODAS = todos.flatMap(d => d.notas), CORD = cordasDe(TODAS), maxC = Math.max(4, ...TODAS.map(n => n.casa || 0)) + 1;
      const W = 640, H = 22 + CORD.length * 32, x0 = 46, dx = (W - x0 - 12) / maxC, y = i => 24 + i * 32, cx_ = c => c === 0 ? x0 - 20 : x0 + (c - .5) * dx;
      cx.pgBraco = () => { const TODAS = todos.flatMap(d => d.notas), y = i => 24 + i * 32;   // P5-1: refeito quando chega uma linha nova (compassos.js)
      let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Braço do baixo com as notas do exercício"><rect x="${x0}" y="10" width="${W - x0 - 12}" height="${H - 32}" rx="4" class="bb-madeira"/>`;
      for (let c = 0; c <= maxC; c++) svg += `<line x1="${x0 + c * dx}" y1="10" x2="${x0 + c * dx}" y2="${H - 22}" class="${c ? 'bb-traste' : 'bb-pestana'}"/>`;
      [3, 5, 7, 9].filter(c => c <= maxC).forEach(c => svg += `<circle cx="${x0 + (c - .5) * dx}" cy="${(y(0) + y(CORD.length - 1)) / 2}" r="4" class="bb-marca"/>`);
      CORD.forEach((c, i) => svg += `<line x1="${x0 - 30}" y1="${y(i)}" x2="${W - 12}" y2="${y(i)}" class="bb-corda" style="stroke-width:${1 + i * .5}"/><text x="8" y="${y(i) + 4}" class="bb-nome">${c}</text>`);
      for (let c = 1; c <= maxC; c++) svg += `<text x="${x0 + (c - .5) * dx}" y="${H - 6}" class="bb-num">${c}</text>`;
      const vistos = new Set();
      TODAS.forEach(n => { const k = n.corda + n.casa; if (!n.corda || vistos.has(k)) return; vistos.add(k); svg += `<g class="bb-nota" data-k="${k}"><circle cx="${cx_(n.casa)}" cy="${y(CORD.indexOf(n.corda))}" r="11"/><text x="${cx_(n.casa)}" y="${y(CORD.indexOf(n.corda)) + 4}">${n.casa}</text></g>`; });
      return svg + '</svg>'; };
      braco = document.createElement('div'); braco.className = 'tab-braco'; braco.innerHTML = cx.pgBraco();
      cx.insertBefore(braco, pre);
    }
    // 03/12: modo palco (trilha Comece no baixo), no visual da seção de tocar da home: cifras e tablatura em papel com
    // cursor vermelho, braço em madeira e barra escura com Play redondo e andamento
    // P2-4 (11/12): linha longa (ex.: blues de 12 compassos) quebra em sistemas de 4 compassos (2 no celular), como numa partitura
    // P5-1 (22/12): "pauta: sim" no player desenha a linha em clave de fá; a tablatura e o braço ficam escondidos até o aluno pedir para conferir
    const comPauta = palco && cx.dataset.pauta === '1' && !!window.PGPauta, tom = cx.dataset.tom || 'C'; let ESQ = 3, largP = 0;
    const TC = { '3/4': 3, '5/4': 5, '7/8': 7 }[cx.dataset.compasso] || 4;   // tempos por compasso (em 7/8 o tempo é a colcheia)
    // P5-5 (23/12): grupos do compasso ímpar (5/4 = 3+2, 7/8 = 2+2+3): o clique acentua o começo de cada grupo e a bateria segue a divisão
    const GR = TC === 5 || TC === 7 ? (cx.dataset.grupos || { 5: '3+2', 7: '2+2+3' }[TC]).split('+').map(Number) : null, INIG = GR ? GR.reduce((a, g) => [...a, a[a.length - 1] + g], [0]) : [0];
    const forteEm = k => INIG.includes(k % TC), batEm = k => { const p = k % TC, g = INIG.indexOf(p); if (TC === 5) return g >= 0 ? 'bumbo' : INIG.includes(p + 1) ? 'caixa' : 'nada'; return g < 0 ? 'nada' : g % 2 ? 'caixa' : 'bumbo'; };
    let POR = TC * 4, cursores = [];
    const varios = () => dados.total > POR, span = () => varios() ? POR : dados.total;
    const sist = t => varios() ? Math.min(Math.floor(t / POR), Math.ceil(dados.total / POR) - 1) : 0;
    const xT = t => { const r = t - sist(t) * POR; if (!comPauta) return 3 + r / span() * 94;
      const c = Math.floor(r / TC + .001), W = (98.5 - ESQ) / (span() / TC), pad = 1500 / largP; return ESQ + c * W + pad + (r - c * TC) / TC * (W - pad); };   // na pauta, cada compasso abre com um respiro depois da barra
    if (palco) {
      cx.classList.add('tab-palco'); pres.forEach(p => p.hidden = true);
      papel = document.createElement('div'); papel.className = 'ss-papel-l';
      pintar = () => {
      const fina = comPauta && dados.notas.some(n => { const f = n.tempo * 4 % 1; return f > .01 && f < .99 || Math.round(n.tempo * 4) % 2; });   // semicolcheias e tercinas na pauta: metade dos compassos por linha
      POR = (window.innerWidth < 600 ? 2 : 4) * TC / (fina ? 2 : 1);
      if (comPauta) { const cs = getComputedStyle(papel); largP = Math.max(240, (papel.isConnected ? papel.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) : cx.clientWidth - 40)); ESQ = (PGPauta.inicio(tom, true) - 6) / largP * 100; }
      const CORDAS = cordasDe(todos.flatMap(d => d.notas)), ALT = 6 + CORDAS.length * 26, yC = i => 18 + i * 26, comp = dados.total >= 2 * TC ? TC : dados.total, nS = varios() ? Math.ceil(dados.total / POR) : 1;
      const evP = comPauta ? PGPauta.eventos(dados, TC) : null;
      let html = ''; papel.classList.toggle('rola', dados.total > 64 || (comPauta && nS > 4));   // P5-4 (22/12): forma longa (32 compassos) rola dentro da caixa, seguindo o cursor
      const PT = (cx.dataset.partes || '').split(' ').filter(Boolean).map(p => { const [nome, c] = p.split(':'); return { nome, n: +c * TC }; }), forma = PT.reduce((a, p) => a + p.n, 0);
      const parteEm = t => { if (!forma || dados.total % forma) return ''; let r = t % forma, ini = 0; for (const p of PT) { if (r === ini) return `<div class="sc-parte">${dados.total > forma ? `Volta ${Math.floor(t / forma) + 1} · ` : ''}${p.nome} <small>compasso ${r / TC + 1}</small></div>`; ini += p.n; } return ''; };
      for (let r = 0; r < nS; r++) {
        const t0 = r * POR * (nS > 1 ? 1 : 0), t1 = nS > 1 ? Math.min(dados.total, t0 + POR) : dados.total, den = t => sist(t) === r;
        const xB = t => t === t0 ? 4 : t >= t0 + span() ? 996 : xT(t) * 10 - (comPauta ? 17500 / largP : 12);
        let svg = `<svg viewBox="0 0 1000 ${ALT}" preserveAspectRatio="none" aria-hidden="true">`;
        CORDAS.forEach((c, i) => svg += `<line class="lin" x1="0" y1="${yC(i)}" x2="${t1 - t0 < span() ? xB(t1) : 1000}" y2="${yC(i)}"/>`);
        for (let t = t0; t <= t1; t += comp) svg += `<line class="bar" x1="${xB(t)}" y1="${yC(0)}" x2="${xB(t)}" y2="${yC(CORDAS.length - 1)}"/>`;
        svg += '</svg>';
        const notasHtml = dados.notas.map((n, i) => den(n.tempo) ? `<span class="sn${n.ghost || n.x ? ' g' : ''}" data-i="${i}" style="left:${xT(n.tempo)}%;top:${yC(CORDAS.indexOf(n.corda))}px">${n.x ? 'x' : n.casa}</span>` : '').join('');
        const cifs = dados.cifras.filter(c => den(c.tempo)), conts = dados.contagem.filter(c => den(c.tempo));
        const pautaHtml = comPauta ? PGPauta.desenhar({ ev: evP, t0, t1: t0 + span(), x: t => xT(t) / 100 * largP, larg: largP, comp: TC, tom, formula: r ? '' : TC + '/4', fim: r === nS - 1, aria: 'Linha escrita em clave de fá' }).svg : '';
        html += `<div class="sc-sist">${parteEm(t0)}${dados.cifras.length ? `<div class="sc-cifras">${cifs.map(c => `<b style="left:${xT(c.tempo)}%">${c.nome}</b>`).join('')}</div>` : ''}${comPauta ? `<div class="sc-mus">${pautaHtml}` : ''}<div class="sc-tab"${CORDAS.length > 4 ? ` style="height:${ALT}px"` : ''}>${svg}${notasHtml}${comPauta ? '</div><i class="sc-cursor"></i></div>' : '<i class="sc-cursor"></i></div>'}${GR || (dados.pausas && dados.pausas.length) ? `<div class="sc-cont" aria-label="Contagem; entre parênteses, pausa">${conts.map(c => `<b class="${c.pausa ? 'pz' : ''}" style="left:${xT(c.tempo)}%">${c.t}</b>`).join('')}</div>` : ''}</div>`;   // 10/12: com pausa, mostra a contagem embaixo
      }
      papel.innerHTML = html;
      cursores = [...papel.querySelectorAll('.sc-cursor')]; cursor = cursores[0]; };
      pintar();
      cx.insertBefore(papel, braco || pre);
      if (braco) papel.after(braco);
      // barra: Play redondo, título/estado, andamento em BPM, e os botões de apoio
      bpm = +cx.dataset.bpm || 70; lento = false;
      barra.className = 'tab-barra sc-barra';
      barra.querySelectorAll('.tb-vel').forEach(b => b.remove());
      const play = barra.querySelector('.tb-play'); play.textContent = ''; play.setAttribute('aria-label', 'Tocar');
      // Lote C (28/12): de 40 a 180, de 1 em 1 (metas como 72 e 84 existem no controle); os botões andam 5 e param na meta da aula quando passam por ela
      const vel = document.createElement('div'); vel.className = 'sc-vel'; vel.setAttribute('role', 'group'); vel.setAttribute('aria-label', 'Andamento');
      vel.innerHTML = `<span class="sc-vel-t">Andamento</span><button type="button" class="sc-passo" data-d="-5" aria-label="5 BPM mais devagar">−5</button><input type="range" min="40" max="180" step="1" value="${bpm}" aria-label="Andamento em BPM"><button type="button" class="sc-passo" data-d="5" aria-label="5 BPM mais rápido">+5</button><output>${bpm}</output>`;
      const faixa = vel.querySelector('input'), poeBpm = v => { bpm = Math.max(40, Math.min(180, v)); faixa.value = bpm; vel.querySelector('output').textContent = bpm; };
      faixa.oninput = () => poeBpm(+faixa.value);
      vel.querySelectorAll('.sc-passo').forEach(b => b.onclick = () => { const d = +b.dataset.d, alvo = bpm + d, av = document.querySelector('.aula-aval'), meta = av ? +av.dataset.bpm : 0; poeBpm(meta && (meta - bpm) * d > 0 && (alvo - meta) * d > 0 ? meta : alvo); });
      play.after(vel);
      if (comPauta) { pintar(); cx.classList.add('com-pauta', 'sem-tab');
        const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'tb-tab'; bt.textContent = 'Mostrar tablatura'; bt.setAttribute('aria-pressed', 'false'); barra.querySelector('.tb-met').after(bt);
        bt.onclick = () => { const some = cx.classList.toggle('sem-tab'); bt.classList.toggle('sel', !some); bt.textContent = some ? 'Mostrar tablatura' : 'Esconder tablatura'; bt.setAttribute('aria-pressed', String(!some)); };
        let lw = window.innerWidth; window.addEventListener('resize', () => { if (window.innerWidth === lw || ativo === parar) return; lw = window.innerWidth; pintar(); }); }
    }
    let sistVisto = -1; const seguir = r => { if (r === sistVisto || !papel.classList.contains('rola')) return; sistVisto = r; const s = papel.children[r]; if (s) papel.scrollTo({ top: s.getBoundingClientRect().top - papel.getBoundingClientRect().top + papel.scrollTop - 12, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
    const acende = col => { if (braco) { braco.querySelectorAll('.bb-nota.on').forEach(x => x.classList.remove('on')); if (col != null) dados.notas.filter(n => n.col === col).forEach(n => braco.querySelector(`[data-k="${n.corda + n.casa}"]`)?.classList.add('on')); }
      if (papel) { papel.querySelectorAll('.sn.on, .pn.on').forEach(x => x.classList.remove('on')); if (col == null) cursores.forEach(c => c.style.opacity = 0);
        else { dados.notas.forEach((n, i) => { if (n.col === col) { papel.querySelector(`[data-i="${i}"]`).classList.add('on'); if (comPauta) papel.querySelectorAll(`.pn[data-p="${i}"]`).forEach(x => x.classList.add('on')); cursores.forEach((c, r) => { if (r === sist(n.tempo)) { seguir(r); c.style.left = xT(n.tempo) + '%'; c.style.opacity = 1; } else c.style.opacity = 0; }); } }); } }
      pre.querySelectorAll('.on').forEach(x => x.classList.remove('on')); if (col == null) return; pre.querySelectorAll(`[data-c="${col}"]`).forEach(x => { if (/[\dxgTP]/.test(x.textContent)) x.classList.add('on'); }); };
    let segura = false;
    const parar = () => { sistVisto = -1; if (segura) { segura = false; acesa(false); } timers.forEach(clearTimeout); timers = []; cortar(); acende(null); st.textContent = ''; if (palco) { btn.classList.remove('on'); btn.setAttribute('aria-label', 'Tocar'); btn.setAttribute('aria-pressed', 'false'); } else btn.textContent = '▶ Ouvir'; if (ativo === parar) ativo = null; };
    // 11/12: o Repetir agenda a próxima volta pelo relógio do áudio, emendada no fim da anterior (antes recomeçava
    // por setTimeout no fim + 0,15 s e a volta engasgava); a próxima é agendada um pouco antes do fim desta
    const tocar = (contar, inicio) => {
      const b = 60 / (lento ? Math.round(bpm * .7) : bpm), t0 = inicio != null && inicio > ctx.currentTime + .02 ? inicio : ctx.currentTime + .15; let ini = t0;
      if (contar) { for (let k = 0; k < TC; k++) { clique(t0 + k * b, forteEm(k)); timers.push(setTimeout(() => st.textContent = 'Contagem: ' + (k + 1), k * b * 1000)); } ini += TC * b; }
      if (met) for (let k = 0; k < dados.total; k++) if (!so24 || k % 4 === 1 || k % 4 === 3) clique(ini + k * b, !so24 && forteEm(k));
      // Lote D (28/12): linha com swing (notas só no tempo e no 'a' de '1 & a') = o chimbal também vai para o 'a'
      const fr = dados.notas.map(n => n.tempo % 1), perto3 = (x, y) => Math.abs(x - y) < .02, sw = fr.some(x => perto3(x, 2 / 3)) && fr.every(x => perto3(x, 0) || perto3(x, 2 / 3));
      if (bat) for (let k = 0; k < dados.total; k++) bateria(ini + k * b, TC === 3 ? (k % 3 ? 1 : 0) : k, b, cx.dataset.compasso === '12/8', GR && batEm(k), TC === 7, sw);
      if (piano) dados.cifras.forEach((c, i) => { const fim = i + 1 < dados.cifras.length ? dados.cifras[i + 1].tempo : dados.total; acorde(ini + c.tempo * b, c.nome, (fim - c.tempo) * b, cx.dataset.setimas === '1'); });
      if (melodia) for (let k = 0; k * TC < dados.total; k++) [0, .5].forEach(m => cantar(ini + (k + m) * TC * b, MEL[k % MEL.length], TC * b / 2));   // a amostra do piano dura ~1,4 s: a nota é repetida no meio do compasso
      const ord = dados.notas.slice().sort((a, c) => a.tempo - c.tempo);
      ord.forEach((n, i) => { const prox = cx.dataset.sustenta === '1' ? ord.find(o => o.tempo > n.tempo && (o.corda === n.corda || Math.floor(o.tempo / TC) > Math.floor(n.tempo / TC) || dados.cifras.some(c => c.tempo > n.tempo && c.tempo <= o.tempo))) : ord.find(o => o.tempo > n.tempo), pz = (dados.pausas || []).filter(p => p > n.tempo); const dur = (Math.min(prox ? prox.tempo : dados.total, ...pz) - n.tempo) * b;
        tocarNota(ini + n.tempo * b, som, n, dur, +pre.dataset.vol || 1);
        timers.push(setTimeout(() => { st.textContent = ''; acende(n.col); }, (ini - ctx.currentTime + n.tempo * b) * 1000)); });
      const fimT = ini + dados.total * b, antes = Math.min(.4, dados.total * b / 2);
      timers.push(setTimeout(() => { if (ativo !== parar) return; if (loop) tocar(false, fimT); else timers.push(setTimeout(parar, Math.max(0, fimT - ctx.currentTime) * 1000)); }, Math.max(0, fimT - antes - ctx.currentTime) * 1000));
    };
    btn.onclick = async () => { ultimoBtn = btn;
      if (palco ? btn.classList.contains('on') : btn.textContent.includes('Parar')) return parar();
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume();
      if (ativo) ativo(); ativo = parar; if (palco) { btn.classList.add('on'); btn.setAttribute('aria-label', 'Parar'); btn.setAttribute('aria-pressed', 'true'); } else btn.textContent = '❚❚ Parar'; st.textContent = 'Carregando…';
      try { await mapa(); await Promise.all([...dados.notas.map(n => carregar(amostra(som, n)[1])), ...(piano && dados.cifras.length ? Object.values(PIANO).map(n => carregar(`/assets/audio/jazz/${n}.mp3`)) : [])]); } catch (e) { st.textContent = 'Não deu para carregar o som.'; return; }
      tocar(true); if (!segura) { segura = true; acesa(true); }
      if (window.gtag) gtag('event', 'tab_ouvir', { som, pagina: location.pathname });
    };
    const bts = [...cx.querySelectorAll('.troca-bt')];
    bts.forEach(bt => bt.onclick = async () => {
      const i = +bt.dataset.i; if (todos[i] === dados) return;
      bts.forEach(x => { x.classList.toggle('on', x === bt); x.setAttribute('aria-pressed', x === bt); });
      const tocava = ativo === parar; if (tocava) parar();
      pre = pres[i]; dados = todos[i]; if (!palco) pres.forEach((p, j) => p.hidden = j !== i); pintar();
      if (window.gtag) gtag('event', 'player_linha', { linha: bt.textContent, pagina: location.pathname });
      if (tocava) { ativo = parar; btn.classList.add('on'); if (!palco) btn.textContent = '❚❚ Parar'; await Promise.all(dados.notas.map(n => carregar(amostra(som, n)[1]))); tocar(false); }
    });
    // Fase 5 (07/12): outra página (criar.js, "Monte sua linha") troca o texto de uma linha; se ela estiver tocando, recomeça com a nova
    cx.pgAtualizar = async (i, texto) => {
      todos[i] = ler(texto);
      pres[i].innerHTML = texto.split('\n').map(l => [...l].map((c, k) => `<span data-c="${k}">${c.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`).join('')).join('\n');
      if (pre !== pres[i]) return;
      const tocava = ativo === parar; if (tocava) parar();
      dados = todos[i]; pintar(); if (comPauta && braco) { papel.scrollTop = 0; braco.innerHTML = cx.pgBraco(); }
      if (tocava) { ativo = parar; btn.classList.add('on'); if (!palco) btn.textContent = '❚❚ Parar'; await Promise.all(dados.notas.map(n => carregar(amostra(som, n)[1]))); tocar(false); }
    };
  });
})();
