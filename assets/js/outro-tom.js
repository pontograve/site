/* B5-8 (23/12/2026): na revisão, a mesma linha em outro tom. Usado no navegador (caixa "Revisão de hoje", progresso.js)
   e na geração do site (gerar.js escolhe a linha de cada aula e os tons que cabem no braço). Só funções puras. */
(function (raiz) {
  const LETRAS = 'FCGDAEB', NAT = { F: -1, C: 0, G: 1, D: 2, A: 3, E: 4, B: 5 }, CIFRA = /^([A-G])([#b]?)((?:maj|m|dim|aug|sus|add|alt|\d|[#b]\d|[°ø+()])*)(?:\/([A-G])([#b]?))?$/;
  const quinta = (l, a) => NAT[l] + (a === '#' ? 7 : a === 'b' ? -7 : 0);                       // posição no ciclo das quintas
  const nome = q => { const o = Math.floor((q + 1) / 7); return LETRAS[((q + 1) % 7 + 7) % 7] + (o === 1 ? '#' : o === -1 ? 'b' : o === 0 ? '' : '?'); };
  const ehCorda = l => /^[CGDAEB]\|/.test(l), ehCifras = l => { const t = l.trim().split(/[\s|]+/).filter(Boolean); return t.length > 0 && t.every(x => CIFRA.test(x)); };
  // passos no ciclo das quintas para subir/descer k semitons sem inventar nome estranho (Mi sustenido, Dó bemol...)
  function passos(cifras, k) {
    const qs = cifras.flatMap(c => { const m = c.match(CIFRA); return [quinta(m[1], m[2]), ...(m[4] ? [quinta(m[4], m[5])] : [])]; });
    const base = (((k * 7) % 12) + 12) % 12, op = [base, base - 12].map(d => ({ d, pior: Math.max(...qs.map(q => Math.abs(q + d - 2))) })).sort((a, b) => a.pior - b.pior)[0];
    return qs.every(q => q + op.d >= -5 && q + op.d <= 10) ? op.d : null;   // de Ré bemol a Lá sustenido (dominantes)
  }
  const cifra = (c, d) => c.replace(CIFRA, (m, l, a, r, bl, ba) => nome(quinta(l, a) + d) + (r || '') + (bl ? '/' + nome(quinta(bl, ba) + d) : ''));
  const cifrasDe = t => { const l = t.split('\n').find(x => !ehCorda(x) && ehCifras(x)); return l ? l.trim().split(/[\s|]+/).filter(Boolean) : []; };
  // devolve a tablatura k casas acima (ou abaixo) com as cifras no tom novo, ou null se não couber
  function transpor(texto, k, maxCasa) {
    let L = texto.replace(/\r/g, '').split('\n'); const larg = Math.max(...L.map(l => l.length)); L = L.map(l => l.padEnd(larg));
    const cs = cifrasDe(texto), d = cs.length ? passos(cs, k) : null; if (d === null) return null;
    const cordas = L.map((l, i) => i).filter(i => ehCorda(L[i])), nums = [];
    for (const i of cordas) for (const m of L[i].slice(2).matchAll(/\d+/g)) { const v = +m[0] + k; if (v < 0 || v > (maxCasa || 15)) return null; nums.push({ i, c: m.index + 2, n: m[0].length, v: String(v) }); }
    const iC = L.findIndex(l => !ehCorda(l) && ehCifras(l));
    // colunas a abrir: número que ganhou um algarismo e não tem traço livre logo depois
    const abrir = new Set(); let G = L.map(l => [...l]);
    nums.forEach(x => { const seg = G[x.i][x.c + x.n]; if (x.v.length > x.n && (seg !== '-' || /\d/.test(G[x.i][x.c + x.n + 1] || ''))) abrir.add(x.c + x.n); });
    nums.forEach(x => { G[x.i][x.c] = x.v; if (x.n === 2) G[x.i][x.c + 1] = x.v.length === 1 ? '-' : ''; x.cresce = x.v.length > x.n; });
    nums.filter(x => x.cresce && !abrir.has(x.c + 1)).forEach(x => { G[x.i][x.c + 1] = ''; });
    [...abrir].sort((a, b) => b - a).forEach(col => G.forEach((g, i) => { const cresceu = nums.some(x => x.i === i && x.cresce && x.c + 1 === col); if (cresceu) return; g.splice(col, 0, ehCorda(L[i]) ? '-' : ' '); }));
    const out = G.map(g => g.join(''));
    if (iC >= 0) {   // cifras: cada nome na mesma coluna de antes (contando as colunas abertas)
      let s = ''; for (const m of L[iC].matchAll(/[^\s|]+/g)) { const col = m.index + [...abrir].filter(a => a <= m.index).length; s = s.padEnd(col) + (s.length > col ? ' ' : '') + cifra(m[0], d); } out[iC] = s;
    }
    return out.map(l => l.trimEnd()).join('\n');
  }
  // maior abertura da mão num compasso (cordas soltas não contam)
  function abertura(texto) {
    const cs = texto.replace(/\r/g, '').split('\n').filter(ehCorda); let pior = 0; if (!cs.length) return 0;
    const barras = [...cs[0]].map((c, i) => c === '|' ? i : -1).filter(i => i >= 0);
    barras.forEach((b, j) => { const f = cs.flatMap(l => [...l.slice(b + 1, barras[j + 1] || l.length).matchAll(/\d+/g)].map(m => +m[0])).filter(Boolean); if (f.length) pior = Math.max(pior, Math.max(...f) - Math.min(...f)); });
    return pior;
  }
  // tons que cabem: sem casa negativa, até a casa 14 (ou a mais alta da linha original + 2) e sem abrir a mão mais que a linha original (mínimo 4 casas)
  function tons(texto) {
    const cs = cifrasDe(texto); if (!cs.length) return [];
    const casas = texto.split('\n').filter(ehCorda).flatMap(l => (l.slice(2).match(/\d+/g) || []).map(Number)), max = Math.max(14, Math.max(...casas) + 2), ab = Math.max(4, abertura(texto));
    return [2, -2, 3, 5, -1, 1, 4, -3].filter(k => { const t = transpor(texto, k, max); return t && abertura(t) <= ab; });
  }
  const API = { transpor, tons, cifra, cifras: cifrasDe, abertura, passos };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else raiz.PGTom = API;
})(typeof window !== 'undefined' ? window : this);
