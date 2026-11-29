// Gera PDF A4 bloco a bloco (cada .pdf-block é rasterizado separadamente — seguro para o limite de canvas do iPhone).
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));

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
