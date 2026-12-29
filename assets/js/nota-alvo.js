/* Ponto Grave · "Toque esta nota" (P3-7, 11/12/2026). <div class="nota-alvo" data-alvos='[["E",3],["A",5],...]' data-titulo="..."></div>
   Usa o detector do afinador (/assets/js/pitch-detector.js, fonte única em js/ na raiz do projeto): só uma nota por vez (monofônico).
   Acerta quando o microfone ouve a nota pedida (ou a mesma nota uma oitava acima: o celular pega o harmônico das notas graves)
   por 3 leituras seguidas. Funciona com o baixo desplugado: o celular perto do corpo do baixo. O resultado fica na aula (pg-progresso). */
(() => {
  const SOLTA = { E: 28, A: 33, D: 38, G: 43 }, CORDA = { E: 'Mi', A: 'Lá', D: 'Ré', G: 'Sol' };
  const PT = ['Dó', 'Dó#', 'Ré', 'Ré#', 'Mi', 'Fá', 'Fá#', 'Sol', 'Sol#', 'Lá', 'Lá#', 'Si'], EN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  // pura, para o teste: a leitura (nota + oitava do detector) conta para o alvo?
  const confere = (alvo, nota, oitava, livre) => { if (livre) return EN.indexOf(nota) === alvo % 12; const m = (oitava + 1) * 12 + EN.indexOf(nota); return m === alvo || m === alvo + 12; };
  window.PGNotaAlvo = { confere, midi: (c, casa) => SOLTA[c] + casa };
  const caixas = document.querySelectorAll('.nota-alvo'); if (!caixas.length) return;
  let det = null; const carregar = () => det || (det = new Promise((ok, erro) => { if (typeof PitchDetector !== 'undefined') return ok(); const s = document.createElement('script'); s.src = '/assets/js/pitch-detector.js'; s.onload = ok; s.onerror = erro; document.head.appendChild(s); }));
  let ativo = null, ctx = null;
  // Lote B (28/12): sem dica, mostra só a nota e a corda (a casa é o que o aluno procura) e sorteia a ordem a cada rodada, sem repetir o nome em seguida
  const embaralhar = l => { for (let t = 0; t < 60; t++) { const v = l.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]); if (v.every((x, k) => !k || x.m % 12 !== v[k - 1].m % 12)) return v; } return l; };
  caixas.forEach(cx => {
    // P5-5 (23/12): 3º item = pergunta ("a terça do Fm") e 4º = nome da resposta; o nome fica escondido e vale em qualquer oitava
    let alvos = JSON.parse(cx.dataset.alvos).map(([c, casa, perg, resp]) => ({ c, casa, m: SOLTA[c] + casa, perg, resp }));
    cx.innerHTML = `<p class="na-tit">${cx.dataset.titulo || 'Toque esta nota'}</p>
      <div class="na-alvo" aria-live="polite"><span class="na-rot">Toque</span><strong class="na-nome">–</strong><span class="na-onde"></span></div>
      <div class="na-pontos">${alvos.map(() => '<i></i>').join('')}</div>
      <p class="na-ouvida">Ouvindo: <b>–</b></p>
      <p class="na-bts"><button type="button" class="btn btn-ouro na-ir">🎤 Começar</button> <button type="button" class="btn btn-linha na-casa" hidden>Mostrar a casa</button> <button type="button" class="btn btn-linha na-pular" hidden>Pular esta nota</button></p>
      <p class="na-dica">Usa o microfone do aparelho; nada é gravado. Baixo desplugado? Aproxime o celular do corpo do baixo e toque firme, uma nota por vez.</p><p class="na-msg" role="status"></p>`;
    const $ = s => cx.querySelector(s), pts = [...cx.querySelectorAll('.na-pontos i')];
    let i = 0, certos = 0, seguidas = 0, ouvindo = false, solte = false, vista = false, ajudas = 0;   // solte: depois de um acerto, espera a nota parar (ou mudar) antes de contar a próxima
    const mostrar = () => { const a = alvos[i]; pts.forEach((p, k) => { p.className = k < i ? 'ok' : k === i && ouvindo ? 'agora' : ''; });
      if (a && a.perg) { $('.na-nome').textContent = a.perg; $('.na-onde').textContent = cx.dataset.onde || 'em qualquer lugar do braço'; }
      else if (a) { $('.na-nome').textContent = PT[a.m % 12]; $('.na-onde').textContent = `na corda ${CORDA[a.c]}${vista ? `, ${a.casa ? `casa ${a.casa}` : 'solta'}` : ''}`; }
      $('.na-casa').hidden = !ouvindo || vista || !a || !!a.perg; };
    const parar = () => { ouvindo = false; seguidas = 0; try { if (typeof PitchDetector !== 'undefined') PitchDetector.stop(); } catch (e) {} ativo = null; $('.na-ir').textContent = '🎤 Começar'; $('.na-pular').hidden = true; mostrar(); };
    const fim = () => { const de = alvos.length; parar(); $('.na-nome').textContent = '✓'; $('.na-onde').textContent = '';
      $('.na-msg').textContent = `${certos} de ${de} notas certas${certos < de ? ` (${de - certos} puladas). Repita até acertar todas sem pular.` : ajudas ? `, ${ajudas} com a casa à mostra. Repita até achar todas sem ver a casa.` : '. Você acha essas notas no braço!'}`; $('.na-ir').textContent = '↻ De novo';
      const av = document.querySelector('.aula-aval[data-aula]');
      if (window.PGP && av) { const k = av.dataset.aula, a = PGP.aula(k), ant = (a.nota_alvo || {}).certas || 0;
        PGP.atualizar(k, { nota_alvo: { certas: Math.max(certos, ant), de, data: new Date().toISOString().slice(0, 10) }, estado: a.estado || 'em-pratica' }); PGP.ev('nota_alvo', { aula: k, certas: certos, de }); }
      else if (window.gtag) gtag('event', 'nota_alvo', { certas: certos, de }); };
    const avancar = (ok, nota) => { const era = alvos[i]; if (ok) { certos++; if (vista) ajudas++; } vista = false; i++; seguidas = 0; solte = ok ? { n: nota } : false; if (i >= alvos.length) return fim(); mostrar(); $('.na-msg').textContent = era.perg ? `${ok ? 'Acertou!' : 'Era'} ${era.resp}: ${era.perg}.` : ok ? 'Acertou!' : ''; };
    const ouvir = r => { if (!ouvindo) return; const b = $('.na-ouvida b');
      if (!r) { b.textContent = '–'; b.className = ''; solte = false; return; }
      const nm = PT[EN.indexOf(r.note)], ok = confere(alvos[i].m, r.note, r.octave, !!alvos[i].perg); b.textContent = nm; b.className = ok ? 'certa' : 'errada';
      if (solte) { if (!ok || r.note !== solte.n) solte = false; else return; }
      seguidas = ok ? seguidas + 1 : 0; if (seguidas >= 3) avancar(true, r.note); };
    $('.na-ir').onclick = async () => {
      if (ouvindo) return parar();
      if (ativo && ativo !== cx) ativo.querySelector('.na-ir').click();
      i = 0; certos = 0; ajudas = 0; vista = false; if (!alvos.some(a => a.perg)) alvos = embaralhar(alvos); $('.na-msg').textContent = 'Preparando o microfone…';
      try { await carregar(); ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); await ctx.resume(); await PitchDetector.start(ctx, ouvir); }
      catch (e) { $('.na-msg').textContent = 'Sem acesso ao microfone. Libere o microfone no navegador (ícone do cadeado) e tente de novo.'; return; }
      ouvindo = true; ativo = cx; $('.na-ir').textContent = '■ Parar'; $('.na-pular').hidden = false; $('.na-msg').textContent = 'Ouvindo… toque a nota.'; mostrar(); };
    $('.na-casa').onclick = () => { vista = true; mostrar(); };
    $('.na-pular').onclick = () => avancar(false);
    mostrar();
  });
})();
