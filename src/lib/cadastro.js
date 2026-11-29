// Cadastro de vistorias: índice, busca por endereço e histórico de revisões.
import { norm } from './catalogo.js';
import { PADROES } from './constants.js';

export const TIPOS_REVISAO = ['Atualização', 'Correção', 'Alteração'];

const ROTULOS = {
  solicitante: 'Solicitante', finalidade: 'Finalidade', dataVistoria: 'Data da vistoria', responsavel: 'Responsável', registro: 'Registro profissional', rrt: 'RRT', modo: 'Modo de emissão',
  regiao: 'Região', micro: 'Microrregião', edificio: 'Edifício/condomínio', bloco: 'Bloco', coluna: 'Coluna', endereco: 'Endereço', bairro: 'Bairro', cidade: 'Cidade', andar: 'Andar', unidade: 'Unidade', iptuRgi: 'Inscrição IPTU/RGI',
  tipologia: 'Tipologia', areaPrivativa: 'Área privativa', areaTotal: 'Área total', idade: 'Idade', quartos: 'Quartos', suites: 'Suítes', banheiros: 'Banheiros', dependencia: 'Dependência', vagas: 'Vagas', tipoVaga: 'Tipo de vaga',
  orientacao: 'Orientação', vista: 'Vista', condominio: 'Condomínio', iptu: 'IPTU mensal', iptuCotaUnica: 'IPTU cota única', obsVistoria: 'Observações da vistoria', precoPretendido: 'Pretensão de venda', aluguelPretendido: 'Pretensão de aluguel',
};
const curto = (v) => { const t = String(v ?? '').trim(); return t === '' ? '(vazio)' : t.length > 40 ? t.slice(0, 40) + '…' : t; };

/** Lista legível das diferenças entre duas versões de uma vistoria. */
export function diferencas(antes, depois) {
  if (!antes) return [];
  const out = [];
  const a = antes.imovel || {}, d = depois.imovel || {};
  for (const k of Object.keys(ROTULOS)) {
    if (String(a[k] ?? '').trim() !== String(d[k] ?? '').trim()) out.push(`${ROTULOS[k]}: ${curto(a[k])} → ${curto(d[k])}`);
  }
  if (String(antes.padrao ?? '') !== String(depois.padrao ?? '')) {
    const n = (p) => PADROES.find((x) => x.n === Number(p))?.nome || '(vazio)';
    out.push(`Padrão: ${n(antes.padrao)} → ${n(depois.padrao)}`);
  }
  const conta = (st, neg) => (st.amostras || []).filter((x) => (x.negocio === 'locacao' ? 'locacao' : 'venda') === neg && x.status === 'aprovado').length;
  for (const [neg, l] of [['venda', 'venda'], ['locacao', 'locação']]) {
    const x = conta(antes, neg), y = conta(depois, neg);
    if (x !== y) out.push(`Amostras de ${l} aprovadas: ${x} → ${y}`);
  }
  const idsA = new Set((antes.amostras || []).map((x) => x.id));
  const novas = (depois.amostras || []).filter((x) => !idsA.has(x.id)).length;
  if (novas) out.push(`${novas} amostra(s) nova(s) incluída(s)`);
  const sig = (st) => JSON.stringify((st.amostras || []).map((x) => [x.id, x.area, x.valor, x.padrao, x.vagas, x.status]));
  if (!novas && sig(antes) !== sig(depois) && conta(antes, 'venda') === conta(depois, 'venda') && conta(antes, 'locacao') === conta(depois, 'locacao')) out.push('Dados de amostras editados');
  if ((antes.fotos || []).length !== (depois.fotos || []).length) out.push(`Fotos: ${(antes.fotos || []).length} → ${(depois.fotos || []).length}`);
  else if (JSON.stringify((antes.fotos || []).map((f) => [f.id, f.categoria, f.legenda])) !== JSON.stringify((depois.fotos || []).map((f) => [f.id, f.categoria, f.legenda]))) out.push('Fotos reordenadas ou legendas editadas');
  if (JSON.stringify(antes.cfg || {}) !== JSON.stringify(depois.cfg || {})) out.push('Parâmetros de cálculo alterados');
  if ((antes.conclusao?.observacoes || '') !== (depois.conclusao?.observacoes || '') || (antes.conclusao?.obsLocacao || '') !== (depois.conclusao?.obsLocacao || '')) out.push('Observações técnicas editadas');
  return out;
}

/** Resumo leve de um registro, para listas. */
export function resumo(rec) {
  const im = rec.imovel || {};
  const h = rec.historico || [];
  return {
    id: rec.id, endereco: im.endereco || '', edificio: im.edificio || '', unidade: im.unidade || '', bloco: im.bloco || '', tipologia: im.tipologia || '', area: im.areaPrivativa || '', bairro: im.bairro || '',
    criadoEm: h[0]?.em || '', atualizadoEm: h[h.length - 1]?.em || '', nRev: h.length, ultimoTipo: h[h.length - 1]?.tipo || '',
  };
}

/** Busca por endereço ou condomínio (sem acento, sem pontuação). */
export function buscar(lista, termo, excetoId) {
  const t = norm(termo);
  if (t.length < 3) return [];
  return lista.filter((r) => r.id !== excetoId && (norm(r.endereco).includes(t) || norm(r.edificio).includes(t) || (t.length >= 6 && t.includes(norm(r.endereco).slice(0, 12)) && norm(r.endereco).length >= 6)));
}

export const dataHora = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
};
