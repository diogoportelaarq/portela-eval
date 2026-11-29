// Dados do cadastro guardados no repositório (GitHub Pages) CIFRADOS com senha: AES-GCM 256, chave derivada por PBKDF2-SHA256.
// Sem a senha, o arquivo publicado é ilegível.
export const URL_DADOS = 'https://diogoportelaarq.github.io/portela-eval/dados/cadastro.enc.json';
const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function chave(senha, salt, iter) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}

export async function baixarCofre() {
  let r;
  try { r = await fetch(URL_DADOS + '?t=' + Date.now(), { cache: 'no-store' }); }
  catch { throw new Error('Não consegui baixar os dados. Abra o app pelo link diogoportelaarq.github.io/portela-eval (dentro do Claude o download é bloqueado).'); }
  if (!r.ok) throw new Error('Arquivo de dados não encontrado no site (' + r.status + ').');
  return r.json();
}

// Teclado de celular costuma pôr maiúscula, espaço ou trocar o hífen por travessão: normaliza antes de testar.
export const normalizarSenha = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\s+/g, '');

export async function abrirCofre(cofre, senha) {
  senha = normalizarSenha(senha);
  const k = await chave(senha, b64d(cofre.salt), cofre.iter);
  let claro;
  try {
    claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(cofre.iv) }, k, b64d(cofre.ct));
  } catch {
    throw new Error('Senha incorreta. Digite as três palavras e o número, separados por hífen.');
  }
  return JSON.parse(new TextDecoder().decode(claro));
}
