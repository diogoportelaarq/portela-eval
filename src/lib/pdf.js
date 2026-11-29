// Gera PDF A4 bloco a bloco (cada .pdf-block é rasterizado separadamente — seguro para o limite de canvas do iPhone).
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));

// Procura, de baixo para cima, uma faixa horizontal toda branca (espaço entre linhas/parágrafos) onde cortar o bloco.
function acharCorte(canvas, maxRow, minRow) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const w = canvas.width;
  const RUN = 8;
  let run = 0;
  for (let y = Math.min(maxRow, canvas.height - 1); y >= minRow; y--) {
    const d = ctx.getImageData(0, y, w, 1).data;
    let branco = true;
    for (let i = 0; i < d.length; i += 4) if (d[i] < 240 || d[i + 1] < 240 || d[i + 2] < 240) { branco = false; break; }
    run = branco ? run + 1 : 0;
    if (run >= RUN) return y + Math.floor(RUN / 2);
  }
  return -1;
}

export async function gerarPDF(root, { titulo = 'Laudo', onProgress } = {}) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  root.classList.add('pdf-mode');
  await nextFrame();
  try {
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const M = 12, W = 210 - 2 * M, TOP = M, BOTTOM = 297 - M - 6, GAP = 2.5;
    let y = TOP;
    const blocks = [...root.querySelectorAll('.pdf-block')];
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      onProgress && onProgress(i + 1, blocks.length);
      if (b.dataset.break === 'before' && y > TOP + 0.1) {
        pdf.addPage();
        y = TOP;
      }
      const canvas = await html2canvas(b, { scale: 2, backgroundColor: '#ffffff', logging: false, useCORS: true, windowWidth: 820 });
      if (!canvas.width || !canvas.height) continue;
      const pxPorMm = canvas.width / W;
      const hmm = canvas.height / pxPorMm;
      const divisivel = !b.querySelector('img, svg, canvas, table') && b.dataset.keep !== 'true';
      const disp0 = BOTTOM - y;
      if (hmm <= BOTTOM - TOP && y + hmm > BOTTOM && divisivel && disp0 >= 35) {
        // bloco de texto que não cabe no resto da página: corta num espaço entre linhas em vez de deixar a página meio vazia
        const corte = acharCorte(canvas, Math.floor(disp0 * pxPorMm), Math.floor(disp0 * pxPorMm * 0.35));
        if (corte > 0) {
          const partes = [[0, corte], [corte, canvas.height]];
          for (const [a, z] of partes) {
            const c = document.createElement('canvas');
            c.width = canvas.width; c.height = z - a;
            c.getContext('2d').drawImage(canvas, 0, a, canvas.width, z - a, 0, 0, canvas.width, z - a);
            const h = (z - a) / pxPorMm;
            if (y + h > BOTTOM + 0.5) { pdf.addPage(); y = TOP; }
            pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', M, y, W, h, undefined, 'FAST');
            c.width = c.height = 0;
            y += h + (a === 0 ? 0 : GAP);
          }
          canvas.width = canvas.height = 0;
          continue;
        }
      }
      if (hmm <= BOTTOM - TOP) {
        if (y + hmm > BOTTOM) {
          pdf.addPage();
          y = TOP;
        }
        pdf.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', M, y, W, hmm, undefined, 'FAST');
        y += hmm + GAP;
      } else {
        // bloco maior que uma página: fatiar
        let sy = 0;
        while (sy < canvas.height) {
          let disp = BOTTOM - y;
          if (disp < 25) {
            pdf.addPage();
            y = TOP;
            disp = BOTTOM - TOP;
          }
          const sh = Math.min(canvas.height - sy, Math.floor(disp * pxPorMm));
          const c = document.createElement('canvas');
          c.width = canvas.width;
          c.height = sh;
          c.getContext('2d').drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
          pdf.addImage(c.toDataURL('image/jpeg', 0.9), 'JPEG', M, y, W, sh / pxPorMm, undefined, 'FAST');
          c.width = c.height = 0;
          sy += sh;
          y += sh / pxPorMm + GAP;
        }
      }
      canvas.width = canvas.height = 0;
    }
    const total = pdf.getNumberOfPages();
    for (let p = 1; p <= total; p++) {
      pdf.setPage(p);
      pdf.setFontSize(7.5);
      pdf.setTextColor(110);
      pdf.setDrawColor(200);
      pdf.line(M, 297 - M - 3, 210 - M, 297 - M - 3);
      pdf.text(titulo, M, 297 - M + 1);
      pdf.text(`Página ${p} de ${total}`, 210 - M, 297 - M + 1, { align: 'right' });
    }
    return pdf.output('blob');
  } finally {
    root.classList.remove('pdf-mode');
  }
}
