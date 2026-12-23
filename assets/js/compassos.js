/* Ponto Grave · compassos novos para ler (P5-1, 22/12/2026). Player com "gerar: basico" ou "gerar: fino" ganha o botão "8 compassos novos",
   que escreve uma linha inédita na seção "Compassos novos" (leitura à primeira vista). O gerador do site usa montar() para as tablaturas das aulas.
   basico = mínimas, semínimas, colcheias, ponto e pausa · fino = semicolcheias, tercinas e ligadura. Só notas naturais até a casa 5. */
(function (raiz, fab) { const m = fab(); if (typeof module === 'object' && module.exports) module.exports = m; else { raiz.PGCompassos = m; m.ligar(); } })(this, function () {
  const NOTA = { E0: 28, E1: 29, E3: 31, A0: 33, A2: 35, A3: 36, D0: 38, D2: 40, D3: 41, G0: 43, G2: 45, G4: 47, G5: 48 }, ESC = Object.values(NOTA), LUGAR = Object.fromEntries(Object.entries(NOTA).map(([k, m]) => [m, k]));
  const perto = (a, b) => Math.abs(a - b) < .02;
  /* comps: [{ cifra, ev: [[lugar|'r', duração], ...] }] → tablatura com contagem. Cada tempo usa 2, 3 ou 4 divisões, conforme o que cai nele. */
  /* P5-5 (23/12): nomes = números da contagem por tempo (7/8 em 2+2+3: '1 2 1 2 1 2 3'); colcheia = true usa uma divisão só por tempo */
  function montar(comps, tempos = 4, { nomes: NM, colcheia } = {}) {
    const L = { G: 'G|', D: 'D|', A: 'A|', E: 'E|' }; let cif = '  ', cont = '  ';
    comps.forEach((c, ci) => {
      let t = 0; const ps = c.ev.map(([k, d]) => { const p = { t, k }; t += d; return p; }); if (!perto(t, tempos)) throw new Error(`compasso ${ci + 1} soma ${t}`);
      const linhas = { G: '', D: '', A: '', E: '' }; let ct = '';
      for (let b = 0; b < tempos; b++) { const nb = ps.filter(p => p.t >= b - .02 && p.t < b + .98), div = nb.some(p => perto(p.t - b, 1 / 3) || perto(p.t - b, 2 / 3)) ? 3 : nb.some(p => perto(p.t - b, .25) || perto(p.t - b, .75)) ? 4 : colcheia && !nb.some(p => perto(p.t - b, .5)) ? 1 : 2;
        const n1 = NM ? NM[b] : b + 1, nomes = { 1: [n1], 2: [n1, 'e'], 3: [n1, '&', 'a'], 4: [n1, 'e', '&', 'a'] }[div];
        for (let s = 0; s < div; s++) { const p = nb.find(x => perto(x.t - b, s / div)); ct += (p && p.k === 'r' ? `(${nomes[s]})` : '' + nomes[s]).padEnd(4); for (const x in linhas) linhas[x] += (p && p.k[0] === x ? p.k.slice(1) : '').padEnd(4, '-'); } }
      cif += (c.cifra || '').padEnd(ct.length + 1); cont += ct + ' '; for (const x in L) L[x] += linhas[x] + '|'; });
    return [...(comps.some(c => c.cifra) ? [cif.trimEnd()] : []), cont.trimEnd(), L.G, L.D, L.A, L.E].join('\n');
  }
  const AC = { C: [0, 4, 7], Dm: [2, 5, 9], Em: [4, 7, 11], F: [5, 9, 0], G: [7, 11, 2], Am: [9, 0, 4] }, RAIZ = { C: 0, Dm: 2, Em: 4, F: 5, G: 7, Am: 9 };
  const PROG = ['C Am F G C Am F C', 'C F G C Am F G C', 'Am F C G Am F G C', 'C G Am F C G F C', 'C Em F G Am Dm G C', 'Am G F G C F G C'];
  const BAS = ['1 1 1 1', '2 2', '2 1 1', '1 1 2', '1 1 1 r1', '1 .5 .5 1 1', '.5 .5 1 .5 .5 1', '1.5 .5 1 1', '1.5 .5 2', '1 1 .5 .5 1', '1 r1 1 1', '2 1 r1', '1 1 1 .5 .5', '3 1'], FIM = ['4', '2 r2', '3 r1'];
  const FB = ['.5 .5', '.25 .25 .25 .25', '.5 .25 .25', '.25 .25 .5', '.75 .25', 't t t', '1'];
  function gerar(modo, rnd = Math.random) {
    const um = l => l[Math.floor(rnd() * l.length)], prog = um(PROG).split(' '); let ant = null, ult = '';
    const num = s => s.split(' ').map(x => ({ r: x[0] === 'r', d: x === 't' ? 1 / 3 : +x.replace('r', '') }));
    const ritmo = i => { if (i === 7) return num(um(FIM)); let r; if (modo !== 'fino') { do r = um(BAS); while (r === ult); ult = r; return num(r); }
      const finos = 1 + Math.floor(rnd() * 2), onde = new Set(); while (onde.size < finos) onde.add(Math.floor(rnd() * 4)); const b = [0, 1, 2, 3].map(k => num(onde.has(k) ? um(FB.slice(1, 6)) : um(['1', '1', '.5 .5'])));
      if (rnd() < .3) { const k = [0, 2].find(k => b[k].length === 2 && perto(b[k][1].d, .5) && b[k + 1].length === 1); if (k != null) { b[k][1] = { r: false, d: 1.5 }; b[k + 1] = []; } }   // ligadura: a colcheia do "e" segura o tempo seguinte
      return b.flat(); };
    const comps = prog.map((ac, i) => ({ cifra: ac, ev: ritmo(i).map((x, j) => { if (x.r) return ['r', x.d];
      let ops = ESC.filter(m => j === 0 ? m % 12 === RAIZ[ac] : AC[ac].includes(m % 12) || (x.d <= .5 && ant != null && Math.abs(ESC.indexOf(m) - ESC.indexOf(ant)) === 1));
      if (ant != null) { const p = ops.filter(m => Math.abs(m - ant) <= (j ? 5 : 7) && (j === 0 || m !== ant || rnd() < .25)); ops = p.length ? p : [ops.reduce((a, m) => Math.abs(m - ant) < Math.abs(a - ant) ? m : a)]; }
      ant = um(ops); return [LUGAR[ant], x.d]; }) }));
    return montar(comps);
  }
  /* B5-7 (23/12): 'cifra' = 16 compassos (verso e refrão) em um de 8 tons, com um acorde de fora em quase todas; 'tom' = a mesma sequência em outro tom.
     Graus em passos do ciclo das quintas a partir do 1, para o nome do acorde sair certo (sustenido ou bemol). A base toca só a tônica. */
  const GRAU = { 1: [0, ''], '2m': [2, 'm'], '3m': [4, 'm'], 4: [-1, ''], 5: [1, ''], '6m': [3, 'm'], '4m': [-1, 'm'], b7: [-2, ''], 27: [2, '7'], 37: [4, '7'], 67: [3, '7'], 17: [0, '7'] };
  const TONS = { Eb: -3, Bb: -2, F: -1, C: 0, G: 1, D: 2, A: 3, E: 4 }, LT = 'FCGDAEB', PCQ = q => ((q * 7) % 12 + 12) % 12;
  const nomeQ = q => { const o = Math.floor((q + 1) / 7); return LT[((q + 1) % 7 + 7) % 7] + (o === 1 ? '#' : o === -1 ? 'b' : ''); };
  const VERSOS = ['1 5 6m 4 1 5 4 5', '1 1 4 4 1 6m 2m 5', '1 3m 4 5 1 3m 4 5', '6m 4 1 5 6m 4 2m 5', '1 4 1 5 6m 4 2m 5', '1 6m 4 5 1 6m 2m 5'];
  const REFROES = ['4 5 3m 6m 4 4m 1 5', '6m 4 1 5 6m 37 4 5', '1 5 b7 4 1 5 4 5', '4 1 5 6m 4 1 27 5', '4 5 1 67 2m 5 1 1', '1 17 4 4m 1 6m 2m 5', '4 5 1 6m 4 5 1 1', '1 37 6m 4 1 27 4 5'], FIXA = '1 5 6m 4 1 2m 5 1';
  let ultTom = 'G';
  function gerarCifra(modo, rnd = Math.random) {
    const um = l => l[Math.floor(rnd() * l.length)]; let tom; do tom = um(Object.keys(TONS)); while (tom === ultTom); ultTom = tom; let ant = null;
    const graus = (modo === 'tom' ? FIXA : um(VERSOS) + ' ' + um(REFROES)).split(' ');
    return montar(graus.map(g => { const [d, tipo] = GRAU[g], q = TONS[tom] + d, pc = PCQ(q);
      // tônica nas cordas Mi e Lá, da casa 1 à 10 (ou solta), a mais perto da anterior
      const ops = [['E', 28], ['A', 33]].map(([c, m]) => { const f = ((pc - m) % 12 + 12) % 12; return { c, f, m: m + f }; }).filter(o => o.f <= 10 && (modo !== 'tom' || o.f > 0));
      const alvo = ant == null ? 34 : ant; const o = ops.sort((a, b) => Math.abs(a.m - alvo) - Math.abs(b.m - alvo) || a.f - b.f)[0]; ant = o.m;
      return { cifra: nomeQ(q) + tipo, ev: modo === 'tom' ? [[o.c + o.f, 1.5], [o.c + o.f, .5], [o.c + o.f, 2]] : [[o.c + o.f, 4]] }; }));
  }
  const ROT = { cifra: '↻ Cifra nova', tom: '↻ Outro tom' };
  const ligar = () => { const go = () => document.querySelectorAll('.tab-ouvir[data-gera]').forEach(cx => { const bts = cx.querySelector('.troca-bts'), alvo = [...cx.querySelectorAll('.troca-bt')].pop(); if (!alvo) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cp-novo'; b.textContent = ROT[cx.dataset.gera] || '↻ 8 compassos novos'; bts.appendChild(b);
      b.onclick = async () => { if (!cx.pgAtualizar) return; if (!alvo.classList.contains('on')) alvo.click(); await cx.pgAtualizar(+alvo.dataset.i, (ROT[cx.dataset.gera] ? gerarCifra : gerar)(cx.dataset.gera)); if (window.gtag) gtag('event', 'compassos_novos', { modo: cx.dataset.gera, pagina: location.pathname }); }; });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); };
  return { montar, gerar, gerarCifra, ligar, NOTA };
});
