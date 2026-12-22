/* Ponto Grave · treino de leitura na pauta (P5-1, 22/12/2026). <div class="leitura" data-modo="linhas|espacos|todas"></div>
   Mostra uma nota em clave de fá; o aluno responde o nome. "todas" = do Mi grave ao Dó da linha suplementar, meta 16 certas em até 20 s.
   O melhor resultado fica na aula (campo `leitura` do pg-progresso); não muda sozinho o estado da aula para dominada. */
(() => {
  const N = { E0: 28, E1: 29, E3: 31, A0: 33, A2: 35, A3: 36, D0: 38, D2: 40, D3: 41, G0: 43, G2: 45, G4: 47, G5: 48 };
  const MODOS = { linhas: { ns: ['E3', 'A2', 'D0', 'D3', 'G2'], tit: 'Só as linhas', de: 10, meta: 9, seg: 0 }, espacos: { ns: ['A0', 'A3', 'D2', 'G0'], tit: 'Só os espaços', de: 10, meta: 9, seg: 0 }, todas: { ns: Object.keys(N), tit: 'Todas, do Mi grave ao Dó agudo', de: 16, meta: 16, seg: 20 } };
  const CORDA = { E: 'Mi', A: 'Lá', D: 'Ré', G: 'Sol' }, NOMES = ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si'];
  const passou = (modo, certas, seg) => { const m = MODOS[modo]; return certas >= m.meta && (!m.seg || seg <= m.seg); };
  // sorteio sem repetir a nota anterior; em "todas", as 13 notas aparecem antes de repetir
  const sortear = (modo, rnd = Math.random) => { const m = MODOS[modo], out = []; let saco = []; while (out.length < m.de) { if (!saco.length) saco = m.ns.slice(); let ops = saco.filter(x => x !== out[out.length - 1]); if (!ops.length) { saco = m.ns.slice(); ops = saco.filter(x => x !== out[out.length - 1]); } const e = ops[Math.floor(rnd() * ops.length)]; saco.splice(saco.indexOf(e), 1); out.push(e); } return out; };
  const pub = { N, MODOS, passou, sortear }; if (typeof module === 'object' && module.exports) { module.exports = pub; return; }
  document.querySelectorAll('.leitura').forEach(cx => {
    const modo = MODOS[cx.dataset.modo] ? cx.dataset.modo : 'todas', M = MODOS[modo];
    cx.innerHTML = `<p class="le-tit">${M.tit}</p><div class="le-pauta"></div><div class="le-bts" role="group" aria-label="Nome da nota">${NOMES.map(n => `<button type="button" class="btn btn-linha le-r" disabled>${n}</button>`).join('')}</div>
      <p class="le-pe"><button type="button" class="btn btn-ouro le-ir">▶ Começar</button> <span class="le-msg" role="status">${M.de} notas. Meta: ${M.meta} certas${M.seg ? ` em até ${M.seg} segundos` : ', sem pressa'}.</span></p>`;
    const $ = s => cx.querySelector(s), rs = [...cx.querySelectorAll('.le-r')], msg = $('.le-msg'); let seq = [], i = -1, certas = 0, t0 = 0, trava = false;
    const pintar = k => { const larg = 230, x0 = 135; $('.le-pauta').innerHTML = PGPauta.desenhar({ ev: k ? [{ t: 0, dur: 1, notas: [{ midi: N[k], i: 0 }] }] : [], t0: 0, t1: 1, comp: 99, x: () => x0, larg, livre: true, aria: 'Pauta em clave de fá com uma nota para ler' }).svg; };
    const nome = k => PGPauta.escrever(N[k]).nome, onde = k => `corda ${CORDA[k[0]]}, ${+k.slice(1) ? 'casa ' + k.slice(1) : 'solta'}`;
    const fim = () => { const seg = Math.round((performance.now() - t0) / 100) / 10, ok = passou(modo, certas, seg), s = String(seg).replace('.', ',');
      rs.forEach(b => b.disabled = true); $('.le-ir').textContent = '↻ De novo'; $('.le-ir').hidden = false; pintar(null);
      msg.textContent = `${certas} de ${M.de} certas em ${s} s. ${ok ? 'Meta alcançada!' : certas < M.meta ? 'Primeiro acerte todas, sem olhar o relógio.' : `Todas certas. Agora é baixar para ${M.seg} s.`}`;
      const av = document.querySelector('.aula-aval[data-aula]');
      if (window.PGP && av) { const k = av.dataset.aula, a = PGP.aula(k), l = Object.assign({}, a.leitura || {}), ant = l[modo];
        if (!ant || certas > ant.certas || (certas === ant.certas && seg < ant.seg)) l[modo] = { certas, de: M.de, seg, passou: ok || !!(ant && ant.passou), data: new Date().toISOString().slice(0, 10) };
        PGP.atualizar(k, { leitura: l, estado: a.estado || 'em-pratica' }); }
      if (window.gtag) gtag('event', 'treino_leitura', { modo, certas, seg }); };
    const prox = () => { i++; trava = false; rs.forEach(b => b.classList.remove('certa', 'errada')); if (i >= seq.length) return fim(); pintar(seq[i]); };
    $('.le-ir').onclick = () => { seq = sortear(modo); i = -1; certas = 0; t0 = performance.now(); rs.forEach(b => b.disabled = false); $('.le-ir').hidden = true; msg.textContent = 'Que nota é esta?'; prox(); };
    rs.forEach(b => b.onclick = () => { if (trava || i < 0 || i >= seq.length) return; trava = true; const k = seq[i], n = nome(k), ok = b.textContent === n;
      if (ok) certas++; else b.classList.add('errada'); rs.find(x => x.textContent === n).classList.add('certa');
      msg.textContent = `${i + 1} de ${M.de} · ${ok ? 'Certo' : 'Era'}: ${n}, ${onde(k)}.`; setTimeout(prox, ok ? 120 : 1100); });
    pintar(null);
  });
})();
