// Integração com o ambiente: impressão, downloads e área de transferência.
export const emIframe = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

let downloadsNs;
export async function getDownloads() {
  if (downloadsNs !== undefined) return downloadsNs;
  try {
    downloadsNs = window.claude && typeof window.claude.use === 'function' ? await window.claude.use('downloads') : null;
  } catch {
    downloadsNs = null;
  }
  return downloadsNs;
}

/** Salva um arquivo: usa a capacidade de downloads do artefato quando existir; senão, link de download comum. */
export async function salvarArquivo(filename, data, mime = 'application/octet-stream') {
  const dl = await getDownloads();
  if (dl) {
    try {
      await dl.save({ filename, data });
      return { ok: true };
    } catch (e) {
      if (e && e.code === 'declined') return { ok: false, msg: 'Download cancelado.' };
      if (e && e.code === 'rate_limited') return { ok: false, msg: 'Aguarde um instante e tente de novo.' };
      if (e && e.code === 'host_unavailable') return { ok: false, msg: 'Este app não salva arquivos. Abra o link no navegador (Safari) para salvar.' };
      // cai para o link comum
    }
  }
  try {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return { ok: true };
  } catch {
    return { ok: false, msg: 'Não foi possível salvar o arquivo neste ambiente.' };
  }
}

export async function copiarTexto(texto) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    /* fallback abaixo */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = texto;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, texto.length);
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

/** Tenta abrir o diálogo de impressão. Retorna false quando o ambiente bloqueia (ex.: artefato em iframe). */
export function tentarImprimir() {
  if (emIframe) return false;
  try {
    window.print();
    return true;
  } catch {
    return false;
  }
}
