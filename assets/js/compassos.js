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
  const ligar = () => { const go = () => document.querySelectorAll('.tab-ouvir[data-gera]').forEach(cx => { const bts = cx.querySelector('.troca-bts'), alvo = [...cx.querySelectorAll('.troca-bt')].pop(); if (!alvo) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'cp-novo'; b.textContent = '↻ 8 compassos novos'; bts.appendChild(b);
      b.onclick = async () => { if (!cx.pgAtualizar) return; if (!alvo.classList.contains('on')) alvo.click(); await cx.pgAtualizar(+alvo.dataset.i, gerar(cx.dataset.gera)); if (window.gtag) gtag('event', 'compassos_novos', { modo: cx.dataset.gera, pagina: location.pathname }); }; });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go(); };
  return { montar, gerar, ligar, NOTA };
});
