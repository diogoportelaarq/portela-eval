// Sincronização do cadastro com o Supabase (Postgres + Storage). Tudo opcional: sem configuração, o app segue 100% local.
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './nuvem.config.js';

export const nuvemConfigurada = !!(SUPABASE_URL && SUPABASE_ANON_KEY);
export const sb = nuvemConfigurada ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'portela-eval-auth' } }) : null;

export class Conflito extends Error {
  constructor(nuvem) { super('conflito'); this.nuvem = nuvem; }
}

export async function sessaoAtual() {
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session || null;
}
export function aoMudarSessao(cb) {
  if (!sb) return () => {};
  const { data } = sb.auth.onAuthStateChange((_e, s) => cb(s));
  return () => data.subscription.unsubscribe();
}
export async function entrar(email, senha) {
  const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password: senha });
  if (error) throw error;
  return data.session;
}
export async function sair() {
  if (sb) await sb.auth.signOut();
}

const META = 'id,endereco,edificio,unidade,bairro,tipologia,area,n_rev,ultimo_tipo,criado_em,atualizado_em,atualizado_por';

/** Lista resumida do cadastro na nuvem (sem os dados completos). */
export async function listarNuvem() {
  const { data, error } = await sb.from('vistorias').select(META).eq('excluido', false).order('atualizado_em', { ascending: false }).limit(2000);
  if (error) throw error;
  return data || [];
}

async function metaNuvem(id) {
  const { data, error } = await sb.from('vistorias').select('id,atualizado_em,atualizado_por,excluido').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

const dataUrlParaBlob = async (u) => (await fetch(u)).blob();
const blobParaDataUrl = (b) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(b); });
const caminho = (vid, fid) => `${vid}/${fid}.jpg`;

/** Envia um registro (dados + fotos). base = atualizado_em da versão que o usuário abriu (ou null se novo). */
export async function enviarRegistro(rec, base, { forcar = false } = {}) {
  const atual = await metaNuvem(rec.id);
  if (atual && !forcar && (!base || new Date(atual.atualizado_em).getTime() > new Date(base).getTime() + 1000)) throw new Conflito(atual);
  // Fotos que ainda não estão no bucket
  const { data: lista } = await sb.storage.from('fotos').list(rec.id, { limit: 1000 });
  const ja = new Set((lista || []).map((o) => o.name));
  for (const f of rec.fotos || []) {
    if (!f.data || ja.has(`${f.id}.jpg`)) continue;
    const { error } = await sb.storage.from('fotos').upload(caminho(rec.id, f.id), await dataUrlParaBlob(f.data), { contentType: 'image/jpeg', upsert: true });
    if (error) throw error;
  }
  const dados = { ...rec, fotos: (rec.fotos || []).map(({ data, ...resto }) => resto), _nuvem: undefined };
  const im = rec.imovel || {}, h = rec.historico || [];
  const linha = {
    id: rec.id, dados, endereco: im.endereco || '', edificio: im.edificio || '', unidade: im.unidade || '', bairro: im.bairro || '',
    tipologia: im.tipologia || '', area: String(im.areaPrivativa || ''), n_rev: h.length, ultimo_tipo: h[h.length - 1]?.tipo || '', excluido: false,
    ...(atual ? {} : { criado_em: h[0]?.em || new Date().toISOString() }),
  };
  const { data, error } = await sb.from('vistorias').upsert(linha).select('atualizado_em,atualizado_por').single();
  if (error) throw error;
  return data;
}

/** Baixa um registro completo, com as fotos em base64. */
export async function baixarRegistro(id) {
  const { data, error } = await sb.from('vistorias').select('dados,atualizado_em,atualizado_por').eq('id', id).single();
  if (error) throw error;
  const rec = data.dados;
  const fotos = [];
  for (const f of rec.fotos || []) {
    const { data: blob } = await sb.storage.from('fotos').download(caminho(id, f.id));
    fotos.push(blob ? { ...f, data: await blobParaDataUrl(blob) } : f);
  }
  return { ...rec, fotos, _nuvem: { atualizadoEm: data.atualizado_em, por: data.atualizado_por, pendente: false } };
}

export async function excluirNuvem(id) {
  const { error } = await sb.from('vistorias').update({ excluido: true }).eq('id', id);
  if (error) throw error;
}
