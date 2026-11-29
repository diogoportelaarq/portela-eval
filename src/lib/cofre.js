// Dados do cadastro guardados no repositório (GitHub Pages) CIFRADOS com senha: AES-GCM 256, chave derivada por PBKDF2-SHA256.
// Sem a senha, o arquivo publicado é ilegível.
export const URL_DADOS = 'https://diogoportelaarq.github.io/portela-eval/dados/cadastro.enc.json';
const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function chave(senha, salt, iter) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}

export async function baixarCofre() {
  const r = await fetch(URL_DADOS + '?t=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('Arquivo de dados não encontrado no site (' + r.status + ').');
  return r.json();
}

export async function abrirCofre(cofre, senha) {
  const k = await chave(senha, b64d(cofre.salt), cofre.iter);
  let claro;
  try {
    claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(cofre.iv) }, k, b64d(cofre.ct));
  } catch {
    throw new Error('Senha incorreta.');
  }
  return JSON.parse(new TextDecoder().decode(claro));
}
