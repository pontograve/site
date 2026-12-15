/* Ponto Grave · interações do site (sem bibliotecas). */
(() => {
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const toque = matchMedia('(hover: none)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Som: cordas de baixo sintetizadas (Karplus-Strong) ---------- */
  let ctx = null, somLigado = false;
  try { somLigado = localStorage.getItem('pg-som') === '1'; } catch (e) {}
  const audio = () => { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
  // Corda de baixo por modelo físico (Karplus-Strong estendido):
  // excitação de dedo com o ponto de toque (filtro em pente), perda de agudos dentro do laço da corda,
  // afinação fracionária, "thump" do dedo; depois corpo, amplificador valvulado leve e compressor.
  const cache = {};
  function buffer(freq) {
    const ac = audio(), sr = ac.sampleRate, chave = Math.round(freq * 10);
    if (cache[chave]) return cache[chave];
    const n = Math.floor(sr * 3.4), P = sr / freq;                     // período em amostras (fracionário)
    const N = Math.floor(P - 0.5), frac = P - 0.5 - N;                // atraso inteiro + parte fracionária
    const ap = (1 - frac) / (1 + frac);                               // passa-tudo para a afinação exata
    const buf = ac.createBuffer(1, n, sr), y = buf.getChannelData(0);
    // excitação: ruído suave (polpa do dedo) com o ponto de toque a ~18% da corda
    const exc = new Float32Array(N + 2); let lp = 0;
    for (let i = 0; i < exc.length; i++) { lp += 0.22 * ((Math.random() * 2 - 1) - lp); exc[i] = lp; }
    const pt = Math.max(1, Math.round(N * 0.18));
    for (let i = exc.length - 1; i >= pt; i--) exc[i] -= exc[i - pt];
    // laço da corda: perda que aumenta com a frequência (cordas graves soam mais)
    const g = Math.pow(0.001, 1 / (freq * (freq < 60 ? 3.6 : freq < 90 ? 3.0 : 2.4)));
    const brilho = 0.5 + Math.min(0.12, freq / 2000);
    let apX = 0, apY = 0, ant = 0;
    for (let i = 0; i < n; i++) {
      const atr = i - N, v = atr >= 0 ? y[atr] : 0;
      const filtrado = brilho * v + (1 - brilho) * ant; ant = v;          // perda de agudos no laço
      const afinado = ap * filtrado + apX - ap * apY; apX = filtrado; apY = afinado;
      y[i] = (i < exc.length ? exc[i] : 0) + g * afinado;
    }
    // "thump": batida grave e curta do dedo contra a corda e o captador
    for (let i = 0; i < sr * 0.03; i++) { const tt = i / sr; y[i] += 0.35 * Math.sin(2 * Math.PI * freq * tt) * Math.exp(-tt * 120); }
    let pico = 0; for (let i = 0; i < n; i++) pico = Math.max(pico, Math.abs(y[i]));
    for (let i = 0; i < n; i++) y[i] /= pico || 1;
    return (cache[chave] = buf);
  }
  let saida = null;
  function cadeia() {   // corpo do baixo, amplificador e compressor, criados uma vez
    if (saida) return saida;
    const ac = audio();
    const corpo1 = ac.createBiquadFilter(); corpo1.type = 'peaking'; corpo1.frequency.value = 100; corpo1.Q.value = 1.1; corpo1.gain.value = 4;
    const corpo2 = ac.createBiquadFilter(); corpo2.type = 'peaking'; corpo2.frequency.value = 250; corpo2.Q.value = 1.4; corpo2.gain.value = 2.5;
    const caixa = ac.createBiquadFilter(); caixa.type = 'lowpass'; caixa.frequency.value = 3200; caixa.Q.value = 0.6;   // falante de baixo
    const valvula = ac.createWaveShaper(); const curva = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curva[i] = Math.tanh(1.6 * x) / Math.tanh(1.6); }
    valvula.curve = curva; valvula.oversample = '2x';
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3.5; comp.attack.value = 0.006; comp.release.value = 0.25;
    const vol = ac.createGain(); vol.gain.value = 0.8;
    corpo1.connect(corpo2).connect(valvula).connect(caixa).connect(comp).connect(vol).connect(ac.destination);
    return (saida = corpo1);
  }
  // Gravações reais de baixo elétrico tocado com os dedos (FluidR3 GM, CC BY 3.0), uma por nota do Desenho 1.
  // Se alguma não carregar, a nota sai pelo modelo físico acima.
  const AMOSTRAS = { 28: 'E1', 33: 'A1', 36: 'C2', 38: 'D2', 40: 'E2', 43: 'G2', 45: 'A2', 48: 'C3', 50: 'D3' };
  const gravadas = {};
  let carregando = null;
  const carregarAmostras = () => carregando || (carregando = Promise.all(Object.entries(AMOSTRAS).map(([m, nome]) =>
    fetch(`/assets/audio/baixo/${nome}.mp3`).then(r => r.arrayBuffer()).then(b => audio().decodeAudioData(b)).then(buf => { gravadas[m] = buf; }).catch(() => {}))));
  let saidaGravada = null;
  const cadeiaGravada = () => {
    if (saidaGravada) return saidaGravada;
    const ac = audio();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 2.5; comp.attack.value = 0.01; comp.release.value = 0.3;
    const vol = ac.createGain(); vol.gain.value = 1.1;
    comp.connect(vol).connect(ac.destination);
    return (saidaGravada = comp);
  };
  // quando: horário no relógio de áudio (agendar a sequência inteira evita atrasos e "engasgos" no celular)
  function tocar(midi, forca = 0.8, dur = 1.6, quando = 0) {
    const ac = audio(), t0 = Math.max(ac.currentTime, quando);
    // nota sem gravação própria: usa a gravação mais próxima, afinada para a altura certa (até 5 semitons: cobre o braço todo, casas 0 a 12)
    const perto = Object.keys(gravadas).map(Number).sort((a, b) => Math.abs(a - midi) - Math.abs(b - midi))[0];
    const rec = perto !== undefined && Math.abs(perto - midi) <= 5 ? gravadas[perto] : null;
    const src = ac.createBufferSource(), g = ac.createGain();
    if (rec) { src.buffer = rec; src.playbackRate.value = Math.pow(2, (midi - perto) / 12); src.connect(g).connect(cadeiaGravada()); }
    else { src.buffer = buffer(440 * Math.pow(2, (midi - 69) / 12)); src.connect(g).connect(cadeia()); }
    g.gain.setValueAtTime(0.9 * forca, t0); g.gain.setTargetAtTime(0, t0 + dur, 0.08);   // a mão abafa a nota
    src.start(t0); src.stop(t0 + dur + 0.6);
    return { src, g };
  }
  // Vozes das cordas do topo: uma nota por corda (a nova abafa a anterior) e no máximo 2 soando juntas
  const vozes = [];
  const abafar = v => { try { const ac = audio(); v.g.gain.cancelScheduledValues(ac.currentTime); v.g.gain.setTargetAtTime(0, ac.currentTime, 0.025); v.src.stop(ac.currentTime + 0.2); } catch (e) {} };
  function tocarCorda(chave, midi, forca) {
    for (let i = vozes.length - 1; i >= 0; i--) if (vozes[i].chave === chave) abafar(vozes.splice(i, 1)[0]);
    while (vozes.length >= 2) abafar(vozes.shift());
    const v = tocar(midi, forca, 2.6); v.chave = chave; vozes.push(v);
    v.src.onended = () => { const i = vozes.indexOf(v); if (i >= 0) vozes.splice(i, 1); };
  }
  const toast = txt => { let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.append(el); }
    el.textContent = txt; el.classList.add('ve'); clearTimeout(el.t); el.t = setTimeout(() => el.classList.remove('ve'), 2200); };
  const ligarSom = () => { if (somLigado) return; somLigado = true; try { localStorage.setItem('pg-som', '1'); } catch (e) {} pintarSom(); audio(); toast('🔊 Som ligado · desligue no botão do topo'); };
  const botaoSom = $('.som');
  const pintarSom = () => { if (botaoSom) { botaoSom.classList.toggle('ligado', somLigado); botaoSom.setAttribute('aria-pressed', somLigado); botaoSom.title = somLigado ? 'Desligar o som' : 'Ligar o som das cordas'; } };
  pintarSom();
  botaoSom && botaoSom.addEventListener('click', () => {
    somLigado = !somLigado; try { localStorage.setItem('pg-som', somLigado ? '1' : '0'); } catch (e) {}
    pintarSom(); if (somLigado) { audio(); tocar(33, 0.7); toast('🔊 Som ligado'); } else toast('🔇 Som desligado');
  });

  /* ---------- Brilho que segue o cursor ---------- */
  const brilho = $('.brilho-cursor');
  if (brilho && false) {   // 15/12: efeito de luz que seguia o mouse desligado (pedido do usuário)
    let bx = innerWidth / 2, by = innerHeight / 2, cx = bx, cy = by;
    addEventListener('pointermove', e => { bx = e.clientX; by = e.clientY; });
    (function seguir() { cx += (bx - cx) * 0.12; cy += (by - cy) * 0.12; brilho.style.transform = `translate(${cx}px, ${cy}px)`; requestAnimationFrame(seguir); })();
  } else if (brilho) brilho.remove();

  /* ---------- Navegação: fundo ao rolar, some ao descer, menu no celular ---------- */
  const nav = $('.nav'); let ultimo = 0;
  addEventListener('scroll', () => {
    const y = scrollY;
    nav.classList.toggle('solida', y > 40);
    nav.classList.toggle('oculta', y > 500 && y > ultimo && !$('.nav ul.aberto'));
    ultimo = y;
    const barra = $('.barra-leitura');
    if (barra) barra.style.width = Math.min(100, y / (document.body.scrollHeight - innerHeight) * 100) + '%';
  }, { passive: true });
  const menu = $('.menu-btn');
  // auditoria 15/12: o botão vira × com o menu aberto; Esc e tocar num link fecham
  const fechaMenu = () => { $('.nav ul').classList.remove('aberto'); menu.classList.remove('aberto'); menu.setAttribute('aria-label', 'Abrir o menu'); menu.setAttribute('aria-expanded', 'false'); };
  menu && menu.addEventListener('click', () => { const ab = $('.nav ul').classList.toggle('aberto'); menu.classList.toggle('aberto', ab); menu.setAttribute('aria-label', ab ? 'Fechar menu' : 'Abrir o menu'); menu.setAttribute('aria-expanded', ab); });
  menu && addEventListener('keydown', e => { if (e.key === 'Escape' && $('.nav ul.aberto')) { fechaMenu(); menu.focus(); } });
  menu && $('.nav ul').addEventListener('click', e => { if (e.target.closest('a')) fechaMenu(); });

  /* ---------- Revelar ao rolar e títulos letra a letra ---------- */
  // Auditoria 15/12: o título fica inteiro no HTML (entra suave, sem partir em letras); o que já está na tela,
  // acima dela ou no alvo de um link (#produtos) aparece na hora, e tudo aparece em 2,5 s mesmo sem rolar
  const mostrar = el => el.classList.add('visivel');
  const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { mostrar(e.target); obs.unobserve(e.target); } }), { threshold: 0.01, rootMargin: '0px 0px 15% 0px' });
  const els = $$('.revelar, .titulo-letras');
  els.forEach(el => { if (el.getBoundingClientRect().top < innerHeight) mostrar(el); else obs.observe(el); });
  const doHash = () => { const a = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); if (a) a.querySelectorAll('.revelar, .titulo-letras').forEach(mostrar); };
  doHash(); addEventListener('hashchange', doHash);
  setTimeout(() => els.forEach(mostrar), 2500);

  /* ---------- Contadores ---------- */
  const obsN = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; obsN.unobserve(e.target);
    const el = e.target, alvo = Number(el.dataset.n), ini = performance.now(), dur = reduz ? 1 : 1600;
    const fmt = v => v.toLocaleString('pt-BR');
    (function passo(t) { const p = Math.min(1, (t - ini) / dur), q = 1 - Math.pow(1 - p, 3); el.textContent = (el.dataset.pre || '') + fmt(Math.round(alvo * q)) + (el.dataset.pos || ''); if (p < 1) requestAnimationFrame(passo); })(ini);
  }), { threshold: 0.5 });
  $$('[data-n]').forEach(el => obsN.observe(el));

  /* ---------- Cartões com inclinação 3D ---------- */
  if (!toque && !reduz) $$('[data-tilt]').forEach(el => {
    const alvo = el.querySelector('.cartao, .livro3d') || el;
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      const base = alvo.classList.contains('livro3d') ? -18 : 0;
      alvo.style.transform = `rotateY(${base + (x - .5) * 16}deg) rotateX(${(.5 - y) * 12}deg)`;
      alvo.style.setProperty('--mx', x * 100 + '%'); alvo.style.setProperty('--my', y * 100 + '%');
    });
    el.addEventListener('pointerleave', () => { alvo.style.transform = ''; });
  });

  /* ---------- As 4 cordas do hero: vibram com o mouse e soam ao clicar ---------- */
  const cordasEl = $('.cordas');
  if (cordasEl) {
    const svg = $('svg', cordasEl), NS = 'http://www.w3.org/2000/svg';
    const CORDAS = [{ nome: 'G', nota: 'Sol', midi: 43, esp: 1.6 }, { nome: 'D', nota: 'Ré', midi: 38, esp: 2.2 }, { nome: 'A', nota: 'Lá', midi: 33, esp: 2.9 }, { nome: 'E', nota: 'Mi', midi: 28, esp: 3.6 }];
    const rotulo = document.createElement('div'); rotulo.className = 'nome-corda'; cordasEl.append(rotulo);
    const aviso = document.createElement('div'); aviso.className = 'aviso-corda'; aviso.textContent = '↓ Toque nas cordas para ouvir'; cordasEl.parentElement.append(aviso);
    { const w = cordasEl.parentElement.querySelector('.wrap'); if (w && document.body.classList.contains('tema-claro')) { aviso.classList.add('alinhado'); const pos = () => { aviso.style.left = (w.getBoundingClientRect().left + parseFloat(getComputedStyle(w).paddingLeft || 0)) + 'px'; }; pos(); addEventListener('resize', pos); } }
    cordasEl.addEventListener('pointerenter', () => carregarAmostras(), { once: true });
    // no celular não há "passar o mouse": carrega as gravações assim que as cordas aparecem na tela
    const obsSom = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { carregarAmostras(); obsSom.disconnect(); } });
    obsSom.observe(cordasEl);
    let W = 0, H = 0;
    const est = CORDAS.map(c => ({ ...c, amp: 0, fase: 0, px: 0.5, el: document.createElementNS(NS, 'path'), rot: document.createElementNS(NS, 'text') }));
    est.forEach(s => { s.el.setAttribute('stroke-width', s.esp); svg.append(s.el); s.rot.setAttribute('class', 'nome'); s.rot.textContent = s.nome; svg.append(s.rot); });
    const medir = () => { const r = cordasEl.getBoundingClientRect(); W = r.width; H = r.height; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); est.forEach((s, i) => { s.y = H * (0.18 + i * 0.22); s.rot.setAttribute('x', 14); s.rot.setAttribute('y', s.y + 4); }); };
    medir(); addEventListener('resize', () => { medir(); animar(); });
    const tangida = (s, x, forca) => { rotulo.textContent = `${s.nota} (${s.nome})`; rotulo.style.left = x + 'px'; rotulo.style.top = s.y + 'px'; rotulo.classList.add('ve'); clearTimeout(rotulo.t); rotulo.t = setTimeout(() => rotulo.classList.remove('ve'), 900); s.px = Math.min(.92, Math.max(.08, x / W)); s.amp = Math.min(26, 6 + forca * 22); s.fase = 0; animar(); };
    let ultY = null, ultX = 0, ultT = 0;
    cordasEl.addEventListener('pointermove', e => {
      const r = cordasEl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = performance.now();
      if (ultY !== null) {
        const vel = Math.min(1, Math.hypot(x - ultX, y - ultY) / Math.max(1, t - ultT) / 2);
        est.forEach(s => { if ((ultY - s.y) * (y - s.y) <= 0 && s.amp < 4) tangida(s, x, vel); });
      }
      ultY = y; ultX = x; ultT = t;
    });
    cordasEl.addEventListener('pointerleave', () => { ultY = null; });
    cordasEl.addEventListener('click', e => {
      const r = cordasEl.getBoundingClientRect(), y = e.clientY - r.top;
      const s = est.reduce((a, b) => Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a); tangida(s, e.clientX - r.left, 0.9);
      aviso.classList.add('some');
      const ac = audio(), ligado = ac.state === 'running' ? null : ac.resume().catch(() => {});   // no celular o áudio começa suspenso
      if (gravadas[s.midi] && !ligado) tocarCorda('corda-' + s.nome, s.midi, 0.85);
      else Promise.race([Promise.all([carregarAmostras(), ligado]), new Promise(r => setTimeout(r, 600))]).then(() => tocarCorda('corda-' + s.nome, s.midi, 0.85));
    });
    // desenho: a corda se curva a partir do ponto onde foi tocada e oscila até parar.
    // O laço só roda enquanto alguma corda vibra (parado, não gasta o processador do celular).
    let t0 = performance.now(), ligado = false;
    function animar() { if (!ligado) { ligado = true; t0 = performance.now(); requestAnimationFrame(quadro); } }
    function quadro(t) {
      const dt = Math.min(48, t - t0) / 1000; t0 = t;
      est.forEach((s, i) => {
        s.fase += dt * (26 + i * -3); s.amp *= Math.pow(0.12, dt);
        const a = s.amp * Math.cos(s.fase * 2 * Math.PI / 3), x0 = 40, x1 = W - 10, px = x0 + (x1 - x0) * s.px;
        s.el.setAttribute('d', s.amp < 0.15 ? `M${x0},${s.y} L${x1},${s.y}` : `M${x0},${s.y} Q${(x0 + px) / 2},${s.y + a * .9} ${px},${s.y + a} Q${(px + x1) / 2},${s.y + a * .9} ${x1},${s.y}`);
      });
      if (est.some(s => s.amp >= 0.15)) requestAnimationFrame(quadro);
      else { est.forEach(s => s.el.setAttribute('d', `M40,${s.y} L${W - 10},${s.y}`)); ligado = false; }
    }
    quadro(t0);
    // ao rolar a página, as cordas vibram de leve (sem som), mais forte quanto mais rápido se rola
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let yAnt = scrollY, tAnt = performance.now(), vez = 0;
      addEventListener('scroll', () => {
        const t = performance.now(), v = Math.abs(scrollY - yAnt) / Math.max(16, t - tAnt); yAnt = scrollY; tAnt = t;
        const r = cordasEl.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || v < 0.15) return;
        const s = est[vez++ % est.length]; if (s.amp < 3) { s.px = 0.3 + Math.random() * 0.4; s.amp = Math.min(14, 3 + v * 6); s.fase = 0; animar(); }
      }, { passive: true });
    }
    // um "acorde" de boas-vindas, sem som, quando a página abre
    if (!reduz) setTimeout(() => est.forEach((s, i) => setTimeout(() => { s.px = .3 + i * .12; s.amp = 14; s.fase = 0; animar(); }, i * 110)), 900);
  }

  /* ---------- Braço interativo: pentatônica de Lá menor, casas 0 a 12 ---------- */
  const braco = $('.braco svg');
  if (braco) {
    // no topo da home (moldura em pé) o braço fica na vertical: casa 0 em cima, Mi à esquerda e Sol à direita
    const caixaV = braco.closest('.braco-vertical');
    const vertical = !!caixaV && caixaV.clientHeight > caixaV.clientWidth;
    const NS = 'http://www.w3.org/2000/svg', CASAS = vertical ? 9 : 12, Wb = 1000, Hb = vertical ? 420 : 230, x0 = 46, larg = (Wb - x0 - 14) / CASAS;
    const CORDAS = [{ n: 'G', midi: 43 }, { n: 'D', midi: 38 }, { n: 'A', midi: 33 }, { n: 'E', midi: 28 }];
    const PENTA = { 9: 'Lá', 0: 'Dó', 2: 'Ré', 4: 'Mi', 7: 'Sol' };   // classe de altura → nome
    const yC = i => 30 + i * ((Hb - 60) / 3), xC = f => f === 0 ? x0 - 22 : x0 + (f - .5) * larg;
    const el = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
    braco.setAttribute('viewBox', vertical ? `-34 0 ${Hb + 34} ${Wb}` : `0 0 ${Wb} ${Hb}`);   // no vertical, margem à esquerda para os números das casas
    for (let f = 0; f <= CASAS; f++) braco.append(el('line', { x1: x0 + f * larg, y1: 18, x2: x0 + f * larg, y2: Hb - 18, stroke: f === 0 ? '#EFE6D6' : '#8D7A62', 'stroke-width': f === 0 ? 7 : 2 }));
    [3, 5, 7, 9].forEach(f => braco.append(el('circle', { cx: xC(f), cy: Hb / 2, r: 7, fill: '#5C4A37' })));
    [Hb / 2 - 34, Hb / 2 + 34].forEach(cy => braco.append(el('circle', { cx: xC(12), cy, r: 7, fill: '#5C4A37' })));
    braco.append(el('rect', { class: 'regiao', x: x0 + 4 * larg + 3, y: 14, width: 4 * larg - 6, height: Hb - 40, rx: 12 }));
    const rr = el('text', { class: 'regiao-rot', x: x0 + 6 * larg, y: 11, 'text-anchor': 'middle' }); rr.textContent = 'DESENHO 1 · CASAS 5–8'; braco.append(rr);
    CORDAS.forEach((c, i) => braco.append(el('line', { x1: x0 - 30, y1: yC(i), x2: Wb - 10, y2: yC(i), stroke: '#CBB89C', 'stroke-width': 1.4 + i * .7 })));
    for (let f = 1; f <= CASAS; f++) { const t = el('text', { x: xC(f), y: Hb - 2, fill: '#8D7A62', 'font-size': vertical ? 30 : 13, 'text-anchor': 'middle', 'font-family': 'Archivo', class: 'casa-num' }); t.textContent = f; braco.append(t); }
    const notas = [], passo = document.querySelector('.passo-braco');
    CORDAS.forEach((c, i) => { for (let f = 0; f <= CASAS; f++) {
      const pc = (c.midi + f) % 12; if (!(pc in PENTA)) continue;
      const g = el('g', { class: 'nota' + (pc === 9 ? ' tonica' : '') }), r = 15;
      g.append(el('circle', { cx: xC(f), cy: yC(i), r }));
      const t = el('text', { x: xC(f), y: yC(i) + 4.5 }); t.textContent = PENTA[pc]; g.append(t);
      const nota = { g, midi: c.midi + f, casa: f, corda: i }; notas.push(nota);
      const acender = () => { g.classList.add('acesa'); clearTimeout(nota.t); nota.t = setTimeout(() => g.classList.remove('acesa'), 700); };
      g.addEventListener('pointerenter', acender);
      // clicar (ou tocar no celular) na nota faz soar a nota
      g.addEventListener('click', () => {
        acender(); const ac = audio(); if (ac.state !== 'running') ac.resume().catch(() => {});
        carregarAmostras().then(() => tocar(nota.midi, .7, 0.9, ac.currentTime + 0.02));
        if (passo) passo.textContent = `${PENTA[(c.midi + f) % 12]} · casa ${f}`;
      });
      g.style.cursor = 'pointer';
      braco.append(g);
    } });
    if (vertical) {   // gira o desenho 90° e devolve os textos à posição de leitura
      const g = el('g', { transform: `translate(${Hb},0) rotate(90)` });
      [...braco.childNodes].forEach(n => g.append(n));
      braco.append(g);
      g.querySelectorAll('text').forEach(t => { const x = t.getAttribute('x'), y = +t.getAttribute('y') - (t.closest('.nota') ? 4.5 : 0); t.setAttribute('transform', `rotate(-90 ${x} ${y})`); if (t.closest('.nota')) { t.setAttribute('y', y); t.setAttribute('dominant-baseline', 'central'); } });
      g.querySelectorAll('.regiao-rot').forEach(t => t.remove());
      g.querySelectorAll('.casa-num').forEach(t => { const x = t.getAttribute('x'); t.setAttribute('y', Hb + 14); t.setAttribute('transform', `rotate(-90 ${x} ${Hb + 14})`); t.setAttribute('dominant-baseline', 'central'); });
    }
    // celular: o braço rola de lado; começa mostrando o Desenho 1 e avisa que dá para arrastar
    const caixaB = braco.closest('.braco');
    if (caixaB && caixaB.scrollWidth > caixaB.clientWidth + 4) {
      caixaB.scrollLeft = (caixaB.scrollWidth - caixaB.clientWidth) * 0.45;
      const dica = document.createElement('div'); dica.className = 'braco-arraste'; dica.textContent = '↔ Arraste para ver o braço inteiro';
      caixaB.after(dica);
    }
    // demonstração: o Desenho 1 (casas 5 a 8) sobe e desce, nota a nota, quando o braço aparece na tela
    const desenho = notas.filter(n => n.casa >= 5 && n.casa <= 8).sort((a, b) => a.midi - b.midi);
    const seq = [...desenho, ...desenho.slice(0, -1).reverse()];
    let rodando = false, comSomAtual = false, timers = [];
    const NOMES = { 9: 'Lá', 0: 'Dó', 2: 'Ré', 4: 'Mi', 7: 'Sol' };
    let agendadas = [];
    const parar = () => { agendadas.forEach(v => { try { v.src.stop(); } catch (e) {} }); agendadas = []; timers.forEach(clearTimeout); timers = []; notas.forEach(n => n.g.classList.remove('acesa')); rodando = false; };
    // o botão (com som) sempre funciona: interrompe a demonstração muda e toca mesmo com "reduzir movimento"
    const demo = comSom => {
      if (rodando && (comSomAtual || !comSom)) return;
      if (!comSom && reduz) return;
      parar(); rodando = true; comSomAtual = comSom;
      const PASSO = comSom ? 0.3 : 0.22;
      let atrasoLuz = 0;
      if (comSom) {   // todas as notas agendadas de uma vez no relógio de áudio: o ritmo não depende do celular estar livre
        const ac = audio(), base = ac.currentTime + 0.12;
        agendadas = seq.map((n, k) => tocar(n.midi, .7, k === seq.length - 1 ? 2.2 : 0.34, base + k * PASSO));
        atrasoLuz = 120 + ((ac.outputLatency || 0) + (ac.baseLatency || 0)) * 1000;   // a luz acende quando o som chega (fone Bluetooth atrasa)
      }
      seq.forEach((n, k) => timers.push(setTimeout(() => {
        n.g.classList.add('acesa'); setTimeout(() => n.g.classList.remove('acesa'), 380);
        if (passo) passo.textContent = `${k + 1} de ${seq.length} · ${NOMES[n.midi % 12]}`;
        if (k === seq.length - 1) { rodando = false; timers.push(setTimeout(() => { if (passo && !rodando) passo.textContent = comSom ? 'Agora tente no seu baixo: casas 5 a 8, começando no Lá.' : ''; }, 600)); }
      }, atrasoLuz + k * PASSO * 1000))); };
    // ao aparecer: só a luz, sem som (o som fica para quem pede)
    new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { demo(false); o.disconnect(); } }), { threshold: .6 }).observe(braco);
    $$('.tocar-desenho').forEach(bt => bt.addEventListener('click', () => {
      const ac = audio(), ligado = ac.state === 'running' ? null : ac.resume().catch(() => {});
      Promise.race([Promise.all([carregarAmostras(), ligado]), new Promise(r => setTimeout(r, 800))]).then(() => demo(true));
      // no celular o braço rola de lado: centraliza o Desenho 1 ao tocar
      const caixa = braco.closest('.braco'); if (caixa && caixa.scrollWidth > caixa.clientWidth) caixa.scrollTo({ left: (caixa.scrollWidth - caixa.clientWidth) * 0.45, behavior: 'smooth' });
    }));
    const obsDes = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { carregarAmostras(); obsDes.disconnect(); } });
    $$('.tocar-desenho').forEach(bt => obsDes.observe(bt));
  }

  /* ---------- Página do livro: antes × depois (mesmo groove em Lá, 2 compassos de colcheias) ---------- */
  {
    const LINHAS = {   // midi por colcheia; 0 = pausa
      antes:  [33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33, 33],
      depois: [33, 0, 33, 36, 38, 0, 40, 43, 45, 0, 43, 40, 38, 36, 33, 0]
    };
    let fila = [];
    $$('.tocar-linha').forEach(bt => bt.addEventListener('click', () => {
      const ac = audio(), ligado = ac.state === 'running' ? null : ac.resume().catch(() => {});
      fila.forEach(v => { try { v.src.stop(); } catch (e) {} }); fila = [];
      $$('.tocar-linha').forEach(b => b.classList.remove('tocando')); bt.classList.add('tocando');
      Promise.race([Promise.all([carregarAmostras(), ligado]), new Promise(r => setTimeout(r, 800))]).then(() => {
        const base = audio().currentTime + 0.1, P = 0.26;
        LINHAS[bt.dataset.linha].forEach((m, k) => { if (m) fila.push(tocar(m, k % 4 === 0 ? .9 : .7, P * 0.9, base + k * P)); });
        setTimeout(() => bt.classList.remove('tocando'), 16 * P * 1000 + 400);
      });
    }));
  }

  /* ---------- App afinador: no computador abre numa janela do tamanho de um celular (mini app);
     no celular (ou se o navegador bloquear a janela) abre em outra aba ---------- */
  $$('a[href^="https://afinador.pontograve.com.br"]').forEach(a => a.addEventListener('click', e => {
    if (matchMedia('(max-width: 900px), (pointer: coarse)').matches) return;
    const w = 420, h = Math.max(640, Math.min(860, (screen.availHeight || 900) - 60));
    const x = Math.max(0, (screen.availLeft || 0) + screen.availWidth - w - 40), y = (screen.availTop || 0) + 30;
    const jan = window.open(a.href, 'afinador-ponto-grave', `popup=yes,width=${w},height=${h},left=${x},top=${y}`);
    if (jan) { e.preventDefault(); jan.focus(); }
  }));

  /* faixa do lançamento: "faltam N dias" */
  $$('[data-faltam]').forEach(el => { const d = Math.ceil((new Date(el.dataset.faltam) - Date.now()) / 864e5); el.textContent = d > 1 ? `faltam ${d} dias` : d === 1 ? 'é amanhã' : 'é hoje'; });

  /* ---------- Mini-teste: 3 perguntas → artigo certo + Mapa grátis ---------- */
  const quiz = $('.quiz');
  if (quiz) {
    const corpo = $('.quiz-corpo', quiz), brinde = quiz.dataset.brinde;
    const PERG = [
      ['Quando a banda toca, você…', [['Fico na tônica, com medo de errar', 'tonica'], ['Arrisco umas notas, mas sem saber por quê', 'escala'], ['Improviso, mas soa sempre igual', 'improviso']]],
      ['A pentatônica para você é…', [['Nunca estudei', 'tonica'], ['Sei um desenho, a "caixinha"', 'escala'], ['Sei os 5 desenhos', 'improviso']]],
      ['Onde você mais toca?', [['Na igreja', 'louvor'], ['Na banda ou com amigos', 'banda'], ['Sozinho, estudando', 'estudo']]]
    ];
    const RES = {
      tonica: ['Sair da tônica sem perder o tempo', 'Você está no ponto certo para dar o primeiro passo: tônica no tempo 1 e mais uma nota da pentatônica.', '/blog/so-toco-a-tonica/'],
      escala: ['Ligar o desenho à música', 'Você já tem a escala na mão. Falta usar no acorde certo, na hora certa.', '/blog/qual-escala-usar-na-musica/'],
      improviso: ['Sair da caixinha', 'Você já improvisa. O próximo passo é ligar os 5 desenhos e criar frases com motivo e espaço.', '/blog/pentatonica-no-baixo-guia/'],
      louvor: ['Linhas que sustentam o louvor', 'Na igreja, o segredo é servir à música: menos notas, no lugar certo.', '/blog/baixo-na-igreja-louvor/']
    };
    let resp = [];
    const mostrar = i => {
      if (i === PERG.length) {
        const n = {}; resp.slice(0, 2).forEach(r => n[r] = (n[r] || 0) + 1);
        const nivel = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
        const [t, d, url] = RES[resp[2] === 'louvor' && nivel === 'tonica' ? 'louvor' : nivel];
        corpo.innerHTML = `<div class="quiz-res"><span class="rot">Seu próximo passo</span><h3>${t}</h3><p>${d}</p>
          <div class="quiz-acoes"><a class="btn btn-ouro" href="${brinde}">Baixar o Mapa grátis →</a><a class="btn btn-linha" href="${url}">Ler o artigo</a></div>
          <button type="button" class="quiz-refazer">Refazer o teste</button></div>`;
        $('.quiz-refazer', corpo).onclick = () => { resp = []; mostrar(0); };
        try { gtag('event', 'quiz_concluido', { resultado: nivel }); } catch (e) {}
        return;
      }
      const [q, ops] = PERG[i];
      corpo.innerHTML = `<div class="quiz-passo"><span class="quiz-n">${i + 1} de ${PERG.length}</span><h3>${q}</h3><div class="quiz-ops">${ops.map(([t, v]) => `<button type="button" data-v="${v}">${t}</button>`).join('')}</div></div>`;
      $$('.quiz-ops button', corpo).forEach(b => b.onclick = () => { resp[i] = b.dataset.v; mostrar(i + 1); });
    };
    mostrar(0);
  }

  /* ---------- Conteúdo por data: data-ate (some na data) e data-desde (aparece na data) ---------- */
  const agora = Date.now();
  $$('[data-ate]').forEach(el => { if (agora >= new Date(el.dataset.ate).getTime()) el.hidden = true; });
  $$('[data-desde]').forEach(el => { if (agora < new Date(el.dataset.desde).getTime()) el.hidden = true; });

  /* ---------- Contagem regressiva da página do livro ---------- */
  $$('[data-contagem]').forEach(box => {
    const alvo = new Date(box.dataset.contagem).getTime(), [d, h, m, s] = $$('b', box);
    const pad = v => String(v).padStart(2, '0');
    const passo = () => { let r = Math.max(0, alvo - Date.now()) / 1000;
      d.textContent = Math.floor(r / 86400); r %= 86400; h.textContent = pad(Math.floor(r / 3600)); r %= 3600; m.textContent = pad(Math.floor(r / 60)); s.textContent = pad(Math.floor(r % 60)); };
    passo(); setInterval(passo, 1000);
  });
})();

/* atalho fixo no celular */
(() => {
  const f = document.querySelector('.cta-fixo'); if (!f) return;
  const rod = document.querySelector('footer'), cook = document.getElementById('aviso-cookies');
  const ver = () => {
    const pertoRodape = rod && rod.getBoundingClientRect().top < innerHeight;
    f.classList.toggle('ve', scrollY > 500 && !pertoRodape && !(cook && !cook.hidden));
  };
  addEventListener('scroll', ver, { passive: true }); ver();
  cook && new MutationObserver(ver).observe(cook, { attributes: true });
})();

