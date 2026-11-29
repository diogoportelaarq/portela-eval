// Redimensiona e comprime fotos antes de armazenar (padrão: lado maior 1600 px, JPEG 0,75).
export async function comprimirImagem(file, { max = 1600, qualidade = 0.75 } = {}) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Formato de imagem não suportado neste navegador'));
      i.src = url;
    });
    const w0 = img.naturalWidth, h0 = img.naturalHeight;
    const k = Math.min(1, max / Math.max(w0, h0));
    const w = Math.round(w0 * k), h = Math.round(h0 * k);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const data = c.toDataURL('image/jpeg', qualidade);
    c.width = c.height = 0; // libera memória no iOS
    return { data, w, h, bytes: Math.round((data.length * 3) / 4) };
  } finally {
    URL.revokeObjectURL(url);
  }
}
