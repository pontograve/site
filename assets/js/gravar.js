/* Ponto Grave · "Grave você tocando" (P4-2, 11/12/2026). Embaixo de cada player (.tab-troca) das aulas.
   MediaRecorder grava o microfone NO APARELHO (blob na memória da página): nada é enviado a servidor nenhum.
   Depois: ouvir a gravação, ouvir a referência (o ▶ do player), as duas juntas, baixar ou apagar. Até 4 minutos (B2-8, 23/12).
   Formato: o primeiro que o navegador aceitar (webm/opus no Chrome e Android, mp4/aac no Safari do iPhone). */
(() => {
  const TIPOS = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/aac', 'audio/ogg;codecs=opus'];
  const MAX = 240, AVISO = 10;
  const tipo = () => (window.MediaRecorder && MediaRecorder.isTypeSupported ? TIPOS.find(t => MediaRecorder.isTypeSupported(t)) : '') || '';
  const iniciar = () => document.querySelectorAll('.tab-troca').forEach(pl => {
    if (pl.dataset.grav) return; pl.dataset.grav = '1';
    const cx = document.createElement('div'); cx.className = 'gravar';
    if (!window.MediaRecorder || !navigator.mediaDevices) { cx.innerHTML = '<p class="gr-dica">Este navegador não grava áudio. No celular, use o Chrome (Android) ou o Safari (iPhone) atualizados.</p>'; pl.after(cx); return; }
    cx.innerHTML = `<div class="gr-bts"><button type="button" class="btn btn-linha gr-rec">🎙 Gravar você tocando</button><span class="gr-tempo" aria-live="polite"></span></div>
      <div class="gr-depois" hidden><audio class="gr-audio" controls preload="auto"></audio>
        <div class="gr-bts"><button type="button" class="btn btn-linha gr-ref">▶ Ouvir a referência</button> <button type="button" class="btn btn-linha gr-juntas">▶ As duas juntas</button> <a class="btn btn-linha gr-baixar" download>Baixar</a> <button type="button" class="btn btn-linha gr-apagar">Apagar</button></div></div>
      <p class="gr-dica">Até ${MAX / 60} minutos. Com fone de ouvido, aperte ▶ Ouvir no player e grave tocando junto. A gravação fica só neste aparelho: nada é enviado.</p><p class="gr-msg" role="status"></p>`;
    pl.after(cx);
    const $ = s => cx.querySelector(s), aud = $('.gr-audio');
    let rec = null, partes = [], url = '', t0 = 0, relogio = 0, stream = null;
    const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const parar = () => { if (rec && rec.state !== 'inactive') rec.stop(); };
    const limpar = () => { if (url) URL.revokeObjectURL(url); url = ''; aud.removeAttribute('src'); $('.gr-depois').hidden = true; };
    $('.gr-rec').onclick = async () => {
      if (rec && rec.state === 'recording') return parar();
      limpar(); $('.gr-msg').textContent = '';
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); }
      catch (e) { $('.gr-msg').textContent = 'Sem acesso ao microfone. Libere o microfone no navegador (ícone do cadeado) e tente de novo.'; return; }
      const t = tipo(); partes = [];
      try { rec = t ? new MediaRecorder(stream, { mimeType: t }) : new MediaRecorder(stream); } catch (e) { rec = new MediaRecorder(stream); }
      rec.ondataavailable = e => { if (e.data && e.data.size) partes.push(e.data); };
      rec.onstop = () => { clearInterval(relogio); stream.getTracks().forEach(tr => tr.stop());
        const b = new Blob(partes, { type: rec.mimeType || t || 'audio/webm' }); url = URL.createObjectURL(b); aud.src = url;
        const ext = /mp4|aac/.test(b.type) ? 'm4a' : /ogg/.test(b.type) ? 'ogg' : 'webm';
        $('.gr-baixar').href = url; $('.gr-baixar').download = `minha-gravacao-${location.pathname.split('/').filter(Boolean).pop() || 'aula'}.${ext}`;
        $('.gr-rec').textContent = '🎙 Gravar de novo'; $('.gr-tempo').textContent = `${fmt((Date.now() - t0) / 1000)} gravados`; $('.gr-depois').hidden = false;
        $('.gr-msg').textContent = 'Ouça sem pena: o tempo bate com o clique? Alguma nota sujou? Use isso na nota de 1 a 4 da aula.';
        if (window.PGP) PGP.ev('gravacao', { pagina: location.pathname, segundos: Math.round((Date.now() - t0) / 1000) }); else if (window.gtag) gtag('event', 'gravacao', { pagina: location.pathname }); };
      rec.start(250); t0 = Date.now(); $('.gr-rec').textContent = '■ Parar';
      relogio = setInterval(() => { const s = (Date.now() - t0) / 1000; $('.gr-tempo').textContent = `● ${fmt(s)}${s >= MAX - AVISO ? ` · para em ${Math.max(0, Math.ceil(MAX - s))} s` : ''}`; if (s >= MAX) parar(); }, 250);
    };
    const play = () => pl.querySelector('.tb-play');
    $('.gr-ref').onclick = () => { aud.pause(); const p = play(); if (p) p.click(); };
    $('.gr-juntas').onclick = () => { aud.currentTime = 0; aud.play(); const p = play(); if (p && !(p.classList.contains('on') || p.textContent.includes('Parar'))) p.click(); };
    $('.gr-apagar').onclick = () => { aud.pause(); limpar(); $('.gr-tempo').textContent = ''; $('.gr-rec').textContent = '🎙 Gravar você tocando'; $('.gr-msg').textContent = 'Gravação apagada.'; };
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
