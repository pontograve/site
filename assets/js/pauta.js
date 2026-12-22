/* Ponto Grave · pauta em clave de fá, desenhada em SVG (P5-1, 22/12/2026).
   Fonte única: o gerador usa nos blocos ```pauta, o player (tab-ouvir.js) nas linhas com "pauta: sim" e o treino de leitura (leitura.js).
   O baixo é escrito uma oitava acima do que soa: a corda Mi solta (midi 28) aparece como Mi2, uma linha suplementar abaixo da pauta. */
(function (raiz, fab) { if (typeof module === 'object' && module.exports) module.exports = fab(); else raiz.PGPauta = fab(); })(this, function () {
  const ABERTA = { B: 23, E: 28, A: 33, D: 38, G: 43, C: 48 }, LETRA = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 }, PT = { C: 'Dó', D: 'Ré', E: 'Mi', F: 'Fá', G: 'Sol', A: 'Lá', B: 'Si' };
  const TOM = { C: 0, G: 1, D: 2, A: 3, E: 4, F: -1, Bb: -2, Eb: -3, Ab: -4, Am: 0, Em: 1, Bm: 2, 'F#m': 3, 'C#m': 4, Dm: -1, Gm: -2, Cm: -3, Fm: -4 };
  const SUST = 'FCGDAEB', BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const armadura = tom => { const n = TOM[tom] || 0, o = {}; for (let i = 0; i < Math.abs(n); i++) o[n > 0 ? SUST[i] : SUST[6 - i]] = n > 0 ? 1 : -1; return o; };
  // midi que soa → letra, alteração e grau na pauta (18 = 1ª linha, Sol2)
  function escrever(midi, tom) {
    const m = midi + 12, pc = m % 12, arm = armadura(tom); let l = 'CDEFGAB'.split('').find(x => (BASE[x] + (arm[x] || 0) + 12) % 12 === pc), alt;
    if (l) alt = arm[l] || 0; else { l = 'CDEFGAB'.split('').find(x => BASE[x] === pc); alt = 0; if (!l) [l, alt] = { 1: ['C', 1], 3: ['E', -1], 6: ['F', 1], 8: ['G', 1], 10: ['B', -1] }[pc]; }
    const oit = Math.floor((m - alt) / 12) - 1; return { l, alt, d: oit * 7 + LETRA[l], nome: PT[l] + (alt > 0 ? '♯' : alt < 0 ? '♭' : '') };
  }
  const perto = (a, b) => Math.abs(a - b) < .01, frac = t => { const f = t - Math.floor(t + .01); return perto(f, 0) ? 0 : f; };
  // corta uma duração em figuras que se leem: nada atravessa a barra; fora do tempo, completa o tempo antes de seguir
  function figuras(t, dur, comp, pausa) {
    const out = []; let q = t, r = dur;
    while (r > .01) {
      const noComp = (q + .001) % comp, falta = comp - noComp, f = frac(q); let max = Math.min(r, falta), v;
      if (f && !(perto(f, .5) && perto(max, 1) && !pausa && !(comp === 4 && perto(noComp, 1.5)))) max = Math.min(max, 1 - f);
      const terc = [1 / 3, 2 / 3].find(x => perto(x, f) || perto(x, frac(q + max)));
      if (terc && max < 1) v = [2 / 3, 1 / 3].find(x => x <= max + .01);
      else { const val = pausa ? [4, 2, 1, .5, .25] : [4, 3, 2, 1.5, 1, .75, .5, .25]; v = val.find(x => x <= max + .01 && !(pausa && x === 2 && noComp > .01 && !perto(noComp, 2))) || max; if (pausa && perto(noComp, 0) && r >= comp - .01) v = comp; }
      out.push({ t: q, dur: v }); q += v; r -= v;
    }
    return out;
  }
  // notas do player ({tempo, midi}) + pausas ([tempo]) → acontecimentos com duração
  function eventos(dados, comp) {
    const ts = [...new Set(dados.notas.map(n => +n.tempo.toFixed(3)))], pz = (dados.pausas || []).filter(p => !ts.some(t => perto(t, p))), ev = [];
    const pts = [...ts.map(t => ({ t })), ...pz.map(t => ({ t, pausa: true }))].sort((a, b) => a.t - b.t);
    if (pts.length && pts[0].t > .01) pts.unshift({ t: 0, pausa: true });
    const seq = pts.filter((p, i) => !(p.pausa && i && pts[i - 1].pausa));
    seq.forEach((p, i) => { const dur = (i + 1 < seq.length ? seq[i + 1].t : dados.total) - p.t, ns = p.pausa ? [] : dados.notas.map((n, k) => ({ n, k })).filter(x => perto(x.n.tempo, p.t));
      const fs = figuras(p.t, dur, comp, p.pausa); fs.forEach((f, k) => ev.push({ t: f.t, dur: f.dur, pausa: !!p.pausa, notas: ns.map(x => ({ midi: x.n.midi, i: x.k, x: x.n.x || x.n.ghost })), liga: !p.pausa && k < fs.length - 1 })); });
    return ev;
  }
  /* desenhar({ ev, t0, t1, x(t), larg, comp, tom, formula, nomes, rotulos, cor, S }) → { svg, dentro, h }: um sistema. x devolve px. */
  function desenhar(o) {
    const S = o.S || 10, comp = o.comp || 4, cor = o.cor || '#1A1714', lin = o.corLinha || '#6E665B', Y1 = (o.topo || 32) + 4 * S, yD = d => Y1 - (d - 18) * S / 2, y0 = Y1 - 4 * S;
    const n1 = v => +v.toFixed(2); let s = '';
    const g = (x, y, k, c, extra = '') => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(S / 10 * k)})" ${extra}>${c}</g>`;
    for (let i = 0; i < 5; i++) s += `<line x1="1" x2="${n1(o.larg - 1)}" y1="${y0 + i * S}" y2="${y0 + i * S}" stroke="${lin}" stroke-width="1.1"/>`;
    s += g(6, y0 + S, 1, `<path d="M1.6 1C1.2-6.5 6.5-10.8 13-10.8C21-10.8 25.6-5.6 25.6 1.6C25.6 13.2 15 21.6 1.6 27.4L.8 25.9C11.8 19.6 18.8 12 18.8 1.8C18.8-4.8 16.6-9 12.2-9C8.6-9 5.6-7 4.9-3.8C5.6-4.2 6.4-4.4 7.2-4.4C9.8-4.4 11.8-2.4 11.8.2C11.8 2.9 9.7 5 7 5C3.8 5 1.8 3.2 1.6 1Z"/><circle cx="30.5" cy="-5" r="2.1"/><circle cx="30.5" cy="5" r="2.1"/>`, `fill="${cor}"`);
    const ALT = { 1: '<path d="M-2-12V13M2-13V12" stroke-width="1.3" fill="none"/><path d="M-5-3.2L5-6V-2.8L-5 0ZM-5 5.2L5 2.4V5.6L-5 8.4Z" stroke="none"/>', '-1': '<path d="M-3-17V6.4" stroke-width="1.4" fill="none"/><path d="M-3 6.6C2 3.6 5 1 5-2C5-5.4 1-6-3-2.6V-.6C-.6-3 2-3 2-.8C2 1.4 0 3.4-3 5Z" stroke="none"/>', 0: '<path d="M-2.6-13V6M2.6-6V13" stroke-width="1.3" fill="none"/><path d="M-2.6-3.6L2.6-5.2V-2.2L-2.6-.6ZM-2.6 4L2.6 2.4V5.4L-2.6 7Z" stroke="none"/>' };
    const alt = (x, d, a) => g(x, yD(d), 1, ALT[a], `fill="${cor}" stroke="${cor}"`);
    let xc = 46 * S / 10; const nT = TOM[o.tom] || 0;
    (nT > 0 ? [24, 21, 25, 22] : [20, 23, 19, 22]).slice(0, Math.abs(nT)).forEach(d => { s += alt(xc, d, nT > 0 ? 1 : -1); xc += S; });
    if (o.formula) ['' + (o.formula.split('/')[0]), o.formula.split('/')[1]].forEach((t, i) => s += `<text x="${n1(xc + 5 * S / 10)}" y="${n1(y0 + (i ? 3.92 : 1.92) * S)}" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="${n1(S * 2.75)}" fill="${cor}">${t}</text>`);
    const barra = (x, f) => `<line x1="${n1(x)}" x2="${n1(x)}" y1="${y0}" y2="${Y1}" stroke="${lin}" stroke-width="${f || 1.5}"/>`;
    if (!o.livre) { for (let t = o.t0 + comp; t < o.t1 - .01; t += comp) s += barra(o.x(t) - 1.75 * S); s += barra(o.larg - 1.5, o.fim ? 4 : 1.5); if (o.fim) s += barra(o.larg - 6.5); }
    const ev = o.ev.filter(e => e.t >= o.t0 - .01 && e.t < o.t1 - .01).map(e => ({ ...e, px: o.x(e.t), ns: e.notas.map(n => ({ ...n, ...escrever(n.midi, o.tom) })).sort((a, b) => a.d - b.d) }));
    const arm = armadura(o.tom); let vis = {}, compAt = -1;
    // grupos de colcheias e semicolcheias: mesma batida, sem pausa no meio
    const grupos = []; ev.forEach(e => { e.trem = !e.pausa && e.dur < 1 - .01 && !perto(e.dur, 2 / 3); const u = grupos[grupos.length - 1]; if (e.trem) { if (u && u.aberto && Math.floor(u[0].t + .01) === Math.floor(e.t + .01)) u.push(e); else { const n = [e]; n.aberto = true; grupos.push(n); } } else if (u) u.aberto = false; });
    const haste = e => { const m = e.ns.reduce((a, n) => a + n.d, 0) / e.ns.length; return m < 22 ? -1 : 1; };   // -1 = para cima
    ev.forEach(e => { if (!e.pausa) { e.dir = haste(e); e.xh = e.px + (e.dir < 0 ? 1 : -1) * .59 * S; const ext = e.dir < 0 ? e.ns[e.ns.length - 1].d : e.ns[0].d; e.yp = yD(ext) + e.dir * 3.4 * S; if (e.dir < 0 && ext < 15) e.yp = Math.min(e.yp, yD(22)); if (e.dir > 0 && ext > 29) e.yp = Math.max(e.yp, yD(22)); } });
    grupos.filter(gr => gr.length > 1).forEach(gr => { const m = gr.reduce((a, e) => a + e.ns[0].d, 0) / gr.length, dir = m < 22 ? -1 : 1; gr.forEach(e => { e.dir = dir; e.xh = e.px + (dir < 0 ? 1 : -1) * .59 * S; e.barra = true; });
      const ys = gr.map(e => yD(dir < 0 ? e.ns[e.ns.length - 1].d : e.ns[0].d) + dir * 3.2 * S), y = dir < 0 ? Math.min(...ys) : Math.max(...ys); gr.forEach(e => e.yp = y);
      const tr = (a, b, k) => `<rect x="${n1(Math.min(a, b) - .6)}" width="${n1(Math.abs(b - a) + 1.2)}" y="${n1(y - (dir < 0 ? 0 : .48 * S) - dir * k * .75 * S)}" height="${n1(.48 * S)}" fill="${cor}"/>`;
      s += tr(gr[0].xh, gr[gr.length - 1].xh, 0);
      const fina = e => e.dur < .3; gr.forEach((e, i) => { if (!fina(e)) return; const a = gr[i + 1], b = gr[i - 1]; if (perto(e.dur, 1 / 3)) return; if (a && fina(a)) s += tr(e.xh, a.xh, 1); else if (!(b && fina(b))) s += tr(e.xh, e.xh + (b ? -1 : 1) * .9 * S, 1); });
      if (gr.every(e => perto(e.dur, 1 / 3))) s += `<text x="${n1((gr[0].xh + gr[gr.length - 1].xh) / 2)}" y="${n1(y + (dir < 0 ? -.5 * S : 1.5 * S))}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="${n1(1.35 * S)}" fill="${cor}">3</text>`; });
    const rotulo = (e, k) => `<text x="${n1(e.px)}" y="${n1(Y1 + (o.nomes ? 4.5 : 3.6) * S)}" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="${o.nomes ? 500 : 700}" font-size="${n1((o.nomes ? 1.1 : 1.15) * S)}" fill="${o.nomes ? lin : cor}">${o.rotulos[k]}</text>`;
    ev.forEach((e, k) => {
      const c = Math.floor((e.t + .01) / comp); if (c !== compAt) { compAt = c; vis = {}; }
      const ponto = perto(e.dur, 3) || perto(e.dur, 1.5) || perto(e.dur, .75);
      if (e.pausa) { const m = y0 + 2 * S, inteira = e.cheia || e.dur >= comp - .01; let x = e.px;
        if (inteira) { if (!e.cheia) x = (e.px + (e.t + comp < o.t1 - .01 ? o.x(e.t + comp) - 1.75 * S : o.larg)) / 2; s += `<rect x="${n1(x - .65 * S)}" y="${n1(m - S)}" width="${n1(1.3 * S)}" height="${n1(.52 * S)}" fill="${cor}"/>`; }
        else if (perto(e.dur, 2)) s += `<rect x="${n1(x - .65 * S)}" y="${n1(m - .52 * S)}" width="${n1(1.3 * S)}" height="${n1(.52 * S)}" fill="${cor}"/>`;
        else if (perto(e.dur, 1)) s += g(x, m, 1, '<path d="M-3.4-14.5L4.2-5C1-1.4 1 2 5.4 7.4C.6 5.6-2.6 7.6 1.4 13.6C-6.4 9.8-6.6 3.4.4 3.8L-5-3.4C-1-7-1-10-3.4-14.5Z"/>', `fill="${cor}"`);
        else { const col = '<circle cx="-3" cy="-4.4" r="2.4"/><path d="M-4.6-3.4C-1-1 2.4-3 4.4-6.4L5.6-5.6L.6 10H-1.2L3-2.6C.6-.8-2.6-1-4.6-3.4Z"/>'; s += g(x, m, 1, col, `fill="${cor}"`); if (e.dur < .3 && !perto(e.dur, 1 / 3)) s += g(x - .32 * S, m + S, 1, col, `fill="${cor}"`); }
        if (o.rotulos && o.rotulos[k]) s += rotulo(e, k); return; }
      const oca = e.dur >= 2 - .01, redonda = e.dur >= 4 - .01; let q = '';
      e.ns.forEach(n => { const y = yD(n.d);
        for (let d = 16; d >= n.d; d -= 2) q += `<line x1="${n1(e.px - S)}" x2="${n1(e.px + S)}" y1="${yD(d)}" y2="${yD(d)}" stroke="${lin}" stroke-width="1.3"/>`;
        for (let d = 28; d <= n.d; d += 2) q += `<line x1="${n1(e.px - S)}" x2="${n1(e.px + S)}" y1="${yD(d)}" y2="${yD(d)}" stroke="${lin}" stroke-width="1.3"/>`;
        const atual = vis[n.d] != null ? vis[n.d] : (arm[n.l] || 0); if (atual !== n.alt) { q += alt(e.px - 1.35 * S, n.d, n.alt); vis[n.d] = n.alt; }
        const cl = `class="pn" data-p="${n.i}"`;
        q += n.x ? `<path ${cl} d="M${n1(e.px - .5 * S)} ${n1(y - .45 * S)}l${S} ${n1(.9 * S)}m0 ${n1(-.9 * S)}l${-S} ${n1(.9 * S)}" stroke="${cor}" stroke-width="1.8" fill="none"/>`
          : oca ? `<g ${cl} fill="${cor}"><path fill-rule="evenodd" transform="translate(${n1(e.px)} ${n1(y)}) rotate(${redonda ? 0 : -20}) scale(${n1(S / 10)})" d="${redonda ? 'M-8 0A8 4.9 0 1 0 8 0A8 4.9 0 1 0-8 0ZM-3.8-1.4A4.2 3.6 40 1 0 3.8 1.4A4.2 3.6 40 1 0-3.8-1.4Z' : 'M-6.5 0A6.5 4.7 0 1 0 6.5 0A6.5 4.7 0 1 0-6.5 0ZM-5.3 0A5.3 2.4 0 1 0 5.3 0A5.3 2.4 0 1 0-5.3 0Z'}"/></g>`
          : `<ellipse ${cl} cx="${n1(e.px)}" cy="${n1(y)}" rx="${n1(.65 * S)}" ry="${n1(.46 * S)}" transform="rotate(-20 ${n1(e.px)} ${n1(y)})" fill="${cor}"/>`;
        if (ponto) q += `<circle cx="${n1(e.px + 1.15 * S)}" cy="${n1(y - (n.d % 2 ? 0 : .5 * S))}" r="${n1(.19 * S)}" fill="${cor}"/>`;
        if (e.liga) { const a = ev[k + 1], x2 = a ? a.px : o.larg - S, up = e.dir > 0 ? -1 : 1, yy = y + up * .75 * S; q += `<path d="M${n1(e.px + .3 * S)} ${n1(yy)}Q${n1((e.px + x2) / 2)} ${n1(yy + up * .95 * S)} ${n1(x2 - .3 * S)} ${n1(yy)}Q${n1((e.px + x2) / 2)} ${n1(yy + up * .6 * S)} ${n1(e.px + .3 * S)} ${n1(yy)}Z" fill="${cor}"/>`; } });
      if (!redonda) { q += `<line x1="${n1(e.xh)}" x2="${n1(e.xh)}" y1="${n1(yD(e.dir < 0 ? e.ns[0].d : e.ns[e.ns.length - 1].d))}" y2="${n1(e.yp)}" stroke="${cor}" stroke-width="${n1(.13 * S)}"/>`;
        if (e.trem && !e.barra) for (let b = 0; b < (e.dur < .3 || perto(e.dur, .75) && false ? 2 : 1); b++) q += `<path transform="translate(${n1(e.xh)} ${n1(e.yp - e.dir * b * .8 * S)}) scale(${n1(S / 10)} ${n1(-e.dir * S / 10)})" d="M0 0C.6 5 8.5 7.5 6.2 17C6.2 12 3.4 9.4 0 8.4Z" fill="${cor}"/>`; }
      s += q;
      const yr = Y1 + 3 * S;
      if (o.nomes) s += `<text x="${n1(e.px)}" y="${n1(yr)}" text-anchor="middle" font-family="Archivo,sans-serif" font-weight="700" font-size="${n1(1.4 * S)}" fill="${o.corNome || cor}">${e.ns.map(n => n.nome).join(' ')}</text>`;
      if (o.rotulos && o.rotulos[k]) s += rotulo(e, k);
    });
    const h = Y1 + (o.nomes ? (o.rotulos ? 5.2 : 3.8) : o.rotulos ? 4.4 : 2.6) * S;
    return { dentro: s, h, larg: o.larg, svg: `<svg class="pauta" viewBox="0 0 ${n1(o.larg)} ${n1(h)}" role="img" aria-label="${o.aria || 'Pauta em clave de fá'}">${s}</svg>` };
  }
  const inicio = (tom, formula, S = 10) => (46 + Math.abs(TOM[tom] || 0) * 10 + (formula ? 28 : 0) + 14) * S / 10;   // largura da clave, da armadura e do compasso
  // bloco ```pauta do .md: "notas: E3 A2 D0" (corda + casa), "nomes: sim", "onde: sim", "titulo:"
  function bloco(raw) {
    const c = Object.fromEntries(raw.split('\n').filter(l => l.includes(':')).map(l => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
    // "A3" = semínima; "A3:2" = mínima; "r:1" = pausa de 1 tempo
    const ns = c.notas.split(/\s+/).map(x => { const m = x.match(/^(?:([BEADGC])(\d+)|r)(?::([\d.]+))?$/); if (!m) throw new Error('pauta: nota inválida ' + x); return { corda: m[1], casa: +m[2], dur: +(m[3] || 1), midi: m[1] ? ABERTA[m[1]] + +m[2] : null }; });
    const passo = +c.passo || 62, ini = inicio(c.tom) + 12, CN = { B: 'Si', E: 'Mi', A: 'Lá', D: 'Ré', G: 'Sol', C: 'Dó' };
    const ev = ns.map((n, i) => ({ t: i * 4, dur: n.dur, pausa: !n.corda, cheia: !n.corda && n.dur === 4, notas: n.corda ? [{ midi: n.midi, i }] : [] })), nomes = ns.map(n => n.corda ? escrever(n.midi, c.tom).nome : 'pausa'), rot = c.rotulos && c.rotulos.split('|').map(x => x.trim());
    const larg = ini + ns.length * passo - passo / 2 + 14, d = desenhar({ ev, t0: 0, t1: ns.length * 4, comp: 999, x: t => ini + t / 4 * passo, larg, tom: c.tom, livre: true, nomes: c.nomes === 'sim', rotulos: rot || c.onde === 'sim' ? rot || ns.map(n => `${CN[n.corda]} ${n.casa}`) : null, aria: `Pauta em clave de fá com ${ns.length} notas${c.nomes === 'sim' ? ': ' + nomes.join(', ') : ''}` });
    return { ...d, titulo: c.titulo || '', nomes };
  }
  /* bloco ```leadsheet: uma "linha:" por sistema, compassos separados por | . Em cada compasso: a cifra e, se houver,
     [: e :] ritornelo · 1. e 2. casas · $ segno · @ "vai para a coda" depois do compasso · (@) começo da coda · "D.S. al Coda" */
  function lerLead(raw) {
    const cfg = {}, linhas = []; raw.split('\n').forEach(l => { const i = l.indexOf(':'); if (i < 0) return; const k = l.slice(0, i).trim(), v = l.slice(i + 1).trim(); if (k !== 'linha') { cfg[k] = v; return; }
      linhas.push(v.split('|').map(b => { const txt = (b.match(/"([^"]+)"/) || [])[1], t = b.replace(/"[^"]+"/, '').trim().split(/\s+/), tem = x => t.includes(x), vo = t.find(x => /^\d\.$/.test(x));
        return { ini: tem('[:'), fim: tem(':]'), volta: vo ? parseInt(vo, 10) : 0, segno: tem('$'), vai: tem('@'), coda: tem('(@)'), txt: txt || '', cifra: t.filter(x => !['[:', ':]', '$', '@', '(@)'].includes(x) && x !== vo).join(' ') }; })); });
    return { cfg, linhas };
  }
  // a ordem em que os compassos são tocados (índices a partir de 0). No D.S. não se repete e vale a última casa
  function percurso(raw) {
    const bs = lerLead(raw).linhas.flat(), ult = Math.max(0, ...bs.map(b => b.volta)), out = []; let i = 0, vez = 1, volta = 0, ds = false, g = 0;
    while (i < bs.length && g++ < 500) { const b = bs[i]; if (b.volta && b.volta !== (ds ? ult : vez)) { i++; continue; }
      if (b.ini) volta = i; out.push(i);
      if (b.vai && ds) { i = bs.findIndex(x => x.coda); continue; }
      if (b.fim && vez === 1 && !ds) { vez = 2; i = volta; continue; }
      if (/^D\.S\./.test(b.txt) && !ds) { ds = true; i = bs.findIndex(x => x.segno); continue; }
      i++; }
    return out.map(k => ({ n: k + 1, cifra: bs[k].cifra }));
  }
  function leadsheet(raw) {
    const { cfg, linhas } = lerLead(raw), S = 11, W = 720, X0 = 74, BW = (W - X0 - 4) / 4, cor = '#1A1714', lin = '#6E665B', dou = '#8A5A12', n1 = v => +v.toFixed(1); let s = '', y = 0, n = 0;
    const t = (x, yy, tam, txt, ex = '') => `<text x="${n1(x)}" y="${n1(yy)}" font-family="Archivo,sans-serif" font-weight="700" font-size="${tam}" fill="${cor}" ${ex}>${txt}</text>`;
    const coda = (x, yy) => `<g stroke="${dou}" stroke-width="2.6" fill="none"><ellipse cx="${n1(x)}" cy="${n1(yy)}" rx="8" ry="10"/><path d="M${n1(x - 14)} ${n1(yy)}h28M${n1(x)} ${n1(yy - 16)}v32"/></g>`;
    const segno = (x, yy) => `<g fill="${dou}" stroke="none"><text x="${n1(x)}" y="${n1(yy + 10)}" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="31">S</text><path d="M${n1(x - 11)} ${n1(yy + 14)}L${n1(x + 9)} ${n1(yy - 15)}l2.6 1.6L${n1(x - 8.4)} ${n1(yy + 15.6)}Z"/><circle cx="${n1(x - 12)}" cy="${n1(yy + 1)}" r="2.4"/><circle cx="${n1(x + 12)}" cy="${n1(yy - 1)}" r="2.4"/></g>`;
    linhas.forEach((bs, r) => {
      const y0 = y + 74, Y1 = y0 + 4 * S, xf = X0 + bs.length * BW, pt = x => `<circle cx="${n1(x)}" cy="${y0 + 1.5 * S}" r="3" fill="${cor}"/><circle cx="${n1(x)}" cy="${y0 + 2.5 * S}" r="3" fill="${cor}"/>`, v = (x, w) => `<rect x="${n1(x)}" y="${y0}" width="${w}" height="${4 * S}" fill="${cor}"/>`;
      s += `<g transform="translate(0 ${y0 - 32})">${desenhar({ ev: [], t0: 0, t1: 1, comp: 99, x: () => 0, larg: xf, livre: true, S, formula: r ? '' : cfg.formula || '4/4' }).dentro}</g>`;
      bs.forEach((b, i) => { const x = X0 + i * BW, xe = x + BW; n++;
        for (let k = 0; k < 4; k++) { const cx = x + 28 + k * (BW - 34) / 4; s += `<path d="M${n1(cx - 5)} ${y0 + 3 * S}L${n1(cx + 6)} ${y0 + S}h4.6L${n1(cx - .4)} ${y0 + 3 * S}Z" fill="${lin}"/>`; }
        s += t(x + 12, y0 - 14, 25, b.cifra) + t(x + 3, Y1 + 17, 13, n, `opacity=".6"`);
        if (b.ini) s += v(x - 3, 5) + v(x + 5, 1.6) + pt(x + 12);
        if (b.fim) s += v(xe - 5, 5) + v(xe - 10, 1.6) + pt(xe - 16); else if (i === bs.length - 1 && r === linhas.length - 1) s += v(xe - 5, 5) + v(xe - 10, 1.6); else if (b.txt) s += v(xe - 1.6, 1.6) + v(xe - 6, 1.6); else s += v(xe - 1.6, 1.6);
        if (b.volta) { const pri = !(bs[i - 1] && bs[i - 1].volta === b.volta), fim = !(bs[i + 1] && bs[i + 1].volta === b.volta); s += `<path d="M${n1(x + (pri ? 3 : 0))} ${y0 - (pri ? 38 : 58)}V${y0 - 58}H${n1(xe - (fim ? 4 : 0))}${fim && b.volta === 1 ? `V${y0 - 38}` : ''}" fill="none" stroke="${cor}" stroke-width="1.8"/>` + (pri ? t(x + 10, y0 - 41, 15, b.volta + '.') : ''); }
        if (b.segno) s += segno(x + 24, y0 - 54); if (b.coda) s += coda(x + 22, y0 - 54) + t(x + 44, y0 - 48, 17, 'Coda'); if (b.vai) s += coda(xe - 14, y0 - 54);
        if (b.txt) s += t(xe - 4, Y1 + 22, 17, b.txt, 'text-anchor="end" font-style="italic"'); });
      y += 152; });
    return { svg: `<svg class="pauta" viewBox="0 0 ${W} ${y}" role="img" aria-label="Lead sheet: ${linhas.flat().map(b => b.cifra).join(', ')}">${s}</svg>`, larg: W, titulo: cfg.titulo || '' };
  }
  return { escrever, eventos, figuras, desenhar, bloco, leadsheet, percurso, inicio, ABERTA, PT };
});
