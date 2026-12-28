/* Ponto Grave · selo do nível Iniciante (Fase 2b, 07/12/2026). Liberado quando a prova e os testes dos módulos estão feitos.
   Desenha um story 1080×1920 no canvas, para baixar ou compartilhar. */
(() => {
  const cx = document.querySelector('.selo-caixa');
  if (!cx || !window.PGP) return;
  const testes = cx.dataset.testes.split(','), nomes = cx.dataset.nomes.split('|'), total = cx.dataset.total;
  // P2-9 (11/12): o mesmo selo serve ao Intermediário (data-nivel, data-num, data-prova…); sem os campos, é o do Iniciante
  const D = cx.dataset, NIVEL = D.nivel || 'Iniciante', NUM = D.num || '01', PROVA = D.prova || 'prova-iniciante', SELO = D.selo || 'CONCLUÍDO',
    SUB = D.sub || `${total} lições · do zero à primeira música`, URL = D.url || 'pontograve.com.br/comece', LINK = D.link || '/comece/', ARQ = `selo-${PROVA.replace('prova-', '')}-ponto-grave.png`;
  const falta = cx.querySelector('.selo-falta'), pronto = cx.querySelector('.selo-pronto');
  const cv = cx.querySelector('.selo-canvas'), g = cv.getContext('2d'), campo = cx.querySelector('.selo-nome');
  const logo = new Image(); logo.src = '/assets/icones/logo-fundo-escuro.svg?v=4';
  const OURO = '#E2B45E', MARFIM = '#F3EBDD', PRETO = '#14110E';
  const data = () => new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const desenhar = async () => {
    try { await document.fonts.load('120px Anton'); } catch (e) {}
    const W = 1080, H = 1920; g.fillStyle = PRETO; g.fillRect(0, 0, W, H);
    // cordas do baixo ao fundo
    g.strokeStyle = 'rgba(226,180,94,.18)'; [300, 440, 580, 720].forEach((x, i) => { g.lineWidth = 9 - i * 2; g.beginPath(); g.moveTo(x + 30, 0); g.lineTo(x + 30, H); g.stroke(); });
    g.strokeStyle = OURO; g.lineWidth = 6; g.strokeRect(70, 70, W - 140, H - 140);
    if (logo.complete && logo.naturalWidth) { const w = 420, h = w * logo.naturalHeight / logo.naturalWidth; g.drawImage(logo, (W - w) / 2, 190, w, h); }
    g.textAlign = 'center';
    g.fillStyle = OURO; g.font = '700 44px Arial, sans-serif'; g.fillText('SELO PONTO GRAVE', W / 2, 560);
    // medalha
    g.beginPath(); g.arc(W / 2, 860, 230, 0, Math.PI * 2); g.fillStyle = OURO; g.fill();
    g.beginPath(); g.arc(W / 2, 860, 200, 0, Math.PI * 2); g.lineWidth = 6; g.strokeStyle = PRETO; g.stroke();
    g.fillStyle = PRETO; g.font = '150px Anton, Impact, sans-serif'; g.fillText(NUM, W / 2, 920);
    g.font = '700 34px Arial, sans-serif'; g.fillText('NÍVEL', W / 2, 760);
    g.fillStyle = MARFIM; let tam = 150; do { g.font = `${tam}px Anton, Impact, sans-serif`; tam -= 6; } while (g.measureText(NIVEL.toUpperCase()).width > W - 220 && tam > 60); g.fillText(NIVEL.toUpperCase(), W / 2, 1270);
    g.fillStyle = OURO; g.font = '80px Anton, Impact, sans-serif'; g.fillText(SELO, W / 2, 1370);
    const nome = (campo.value || '').trim();
    g.fillStyle = MARFIM; g.font = '600 56px Georgia, serif'; if (nome) g.fillText(nome, W / 2, 1500);
    g.font = '38px Georgia, serif'; g.fillStyle = 'rgba(243,235,221,.8)';
    g.fillText(SUB, W / 2, nome ? 1580 : 1520);
    g.fillText(data(), W / 2, nome ? 1640 : 1580);
    g.fillStyle = OURO; g.font = '700 40px Arial, sans-serif'; g.fillText(URL, W / 2, 1760);
  };
  const arquivo = () => new Promise(r => cv.toBlob(b => r(new File([b], ARQ, { type: 'image/png' })), 'image/png'));
  cx.querySelector('.selo-baixar').onclick = async () => {
    await desenhar(); const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = ARQ; a.click();
    PGP.ev('selo_nivel', { nivel: NIVEL, acao: 'baixar' });
  };
  cx.querySelector('.selo-compartilhar').onclick = async () => {
    await desenhar(); const f = await arquivo();
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: 'Selo Ponto Grave', text: `Concluí o nível ${NIVEL} da Ponto Grave! ${URL}` }); PGP.ev('selo_nivel', { nivel: NIVEL, acao: 'compartilhar' }); } catch (e) {} }
    else cx.querySelector('.selo-baixar').click();
  };
  campo.oninput = desenhar; logo.onload = desenhar;
  // 28/12: teste criado depois (data-testes-desde = dia em que entrou): quem passou na prova antes desse dia não precisa dele e não perde o selo
  const desde = (D.testesDesde || '').split(',');
  const atualizar = () => {
    const prova = PGP.estado(PROVA) === 'dominada', quando = PGP.aula(PROVA).data || '';
    const faltam = testes.map((t, i) => PGP.estado(t) === 'dominada' || (prova && desde[i] && quando < desde[i]) ? null : nomes[i]).filter(Boolean);
    const ok = prova && !faltam.length;
    pronto.hidden = !ok;
    falta.innerHTML = ok ? `<strong>Parabéns! Você concluiu o nível ${NIVEL}.</strong> Este é o seu selo:`
      : `Para liberar o selo, faltam: ${[prova ? '' : 'passar nesta prova', ...faltam.map(n => `o teste do módulo <a href="${LINK}">${n}</a>`)].filter(Boolean).join('; ')}.`;
    if (ok) desenhar();
  };
  document.addEventListener('pg-progresso', atualizar);
  atualizar();
})();
