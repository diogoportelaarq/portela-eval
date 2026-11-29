// Uso: SENHA=... node scripts/cifrar.mjs backup.json public/dados/cadastro.enc.json
import fs from 'fs';
import { webcrypto as crypto } from 'crypto';
const [, , ent, sai] = process.argv;
const senha = process.env.SENHA;
if (!senha || !ent || !sai) { console.error('SENHA=... node scripts/cifrar.mjs entrada.json saida.json'); process.exit(1); }
const dados = fs.readFileSync(ent);
const j = JSON.parse(dados);
const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iter = 250000;
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, dados));
const b64 = (u) => Buffer.from(u).toString('base64');
fs.writeFileSync(sai, JSON.stringify({ v: 1, app: 'PORTELA EVAL', geradoEm: new Date().toISOString(), exportadoEm: j.exportadoEm || null, iter, salt: b64(salt), iv: b64(iv), ct: b64(ct) }));
console.log('ok', sai, fs.statSync(sai).size);
