import { PADROES, VISTAS } from './constants.js';
import { brl, fmt0, num, money, ok } from './calc.js';
import { nomeMicro } from './catalogo.js';

// Diferenciais reconhecidos no texto da vistoria e nas legendas das fotos.
// Só entra no anúncio o que foi anotado na vistoria: nada é inventado.
const DIFERENCIAIS = [
  { re: /piscina com spa|spa/i, txt: 'Piscina com spa' },
  { re: /piscina(?! com spa)/i, txt: 'Piscina', se: (t) => !/spa/i.test(t) },
  { re: /sauna/i, txt: 'Sauna' },
  { re: /gourmet|churrasqueira/i, txt: 'Área gourmet com churrasqueira', se: (t) => /churrasqueira/i.test(t) },
  { re: /gourmet/i, txt: 'Área gourmet', se: (t) => !/churrasqueira/i.test(t) },
  { re: /ar-condicionado|ar condicionado|split/i, txt: 'Ar-condicionado em todos os ambientes', se: (t) => /todos os ambientes|toda a casa/i.test(t) },
  { re: /closet/i, txt: 'Closet na suíte master' },
  { re: /banheira|hidro/i, txt: 'Banheira na suíte master' },
  { re: /terraço|rooftop|cobertura/i, txt: 'Terraço' },
  { re: /mobília|mobiliad/i, txt: 'Parte da mobília incluída', se: (t) => /parte da mob/i.test(t) },
  { re: /mobiliad/i, txt: 'Mobiliado', se: (t) => !/parte da mob/i.test(t) },
  { re: /marcenaria/i, txt: 'Marcenaria planejada' },
  { re: /barca/i, txt: 'Barca do condomínio para a praia' },
  { re: /home office|escritório/i, txt: 'Espaço para home office' },
  { re: /elevador/i, txt: 'Elevador privativo', se: (t) => /elevador privativo/i.test(t) },
  { re: /gerador/i, txt: 'Gerador' },
  { re: /energia solar|placas? solar/i, txt: 'Energia solar' },
];

export function diferenciais(state) {
  const t = [state.imovel.obsVistoria || '', ...(state.fotos || []).map((f) => f.legenda || '')].join(' \n ');
  const out = [];
  for (const d of DIFERENCIAIS) if (d.re.test(t) && (!d.se || d.se(t)) && !out.includes(d.txt)) out.push(d.txt);
  return out;
}

const plural = (n, um, varios) => `${n} ${Number(n) === 1 ? um : varios}`;
const isCasa = (im) => /^Casa/i.test(im.tipologia || '');

/**
 * Monta o texto de anúncio a partir dos dados vistoriados.
 * negocio: 'venda' | 'locacao'; preco: valor numérico já escolhido; opts.condominio: mostra o nome do condomínio.
 */
export function gerarAnuncio(state, { negocio = 'venda', preco, mostrarCondominio = true } = {}) {
  const im = state.imovel;
  const loc = negocio === 'locacao';
  const area = num(im.areaPrivativa);
  const quartos = num(im.quartos), suites = num(im.suites), banh = num(im.banheiros), vagas = num(im.vagas);
  const P = PADROES.find((p) => p.n === Number(state.padrao));
  const casa = isCasa(im);
  const tipo = casa ? (/condom/i.test(im.tipologia) ? 'Casa em condomínio' : 'Casa') : (im.tipologia || 'Imóvel');
  const local = [mostrarCondominio && im.edificio ? im.edificio : null, im.bairro || null].filter(Boolean).join(', ');
  const micro = nomeMicro(state.catalogo, im.micro);
  const difs = diferenciais(state);
  const obs = im.obsVistoria || '';
  const triplex = /triplex/i.test(obs) ? 'triplex' : /duplex/i.test(obs) ? 'duplex' : '';
  const primeira = /primeira locação|nunca habitad|1ª locação/i.test(obs);
  const novo = num(im.idade) <= 2 && ok(num(im.idade));
  const vista = VISTAS.find((v) => v.id === im.vista);
  const cond = money(im.condominio), iptu = money(im.iptu), cota = money(im.iptuCotaUnica);

  // Título (portais costumam cortar em torno de 100 caracteres)
  const tPartes = [
    `${mostrarCondominio && im.edificio && casa ? 'Casa' : tipo}${triplex ? ' ' + triplex : ''}`,
    ok(suites) && suites === quartos && suites > 0 ? plural(suites, 'suíte', 'suítes') : ok(quartos) ? plural(quartos, 'quarto', 'quartos') : null,
    ok(area) ? `${fmt0(area)} m²` : null,
    difs.find((d) => /piscina/i.test(d)) ? 'piscina' : null,
  ].filter(Boolean);
  let titulo = `${tPartes.join(', ')}${local ? ` — ${local}` : ''}`;
  if (loc && primeira) titulo = `1ª locação: ${titulo}`;
  if (titulo.length > 100) titulo = titulo.slice(0, 99) + '…';

  // Abertura
  const L = [];
  const abertura = [];
  const tipoAb = mostrarCondominio && im.edificio && casa ? 'casa' : tipo.toLowerCase();
  abertura.push(`${loc ? 'Para alugar' : 'À venda'}: ${tipoAb}${triplex ? ' ' + triplex : ''}${novo ? (casa ? ' nova' : ' novo') : ''}${primeira && loc ? ', em primeira locação,' : ''}`);
  if (mostrarCondominio && im.edificio) abertura[0] += ` no condomínio ${im.edificio}${im.bairro ? `, ${im.bairro}` : ''}`;
  else if (im.bairro) abertura[0] += ` — ${im.bairro}`;
  abertura[0] += '.';
  if (/a maior do condom/i.test(obs)) abertura.push('É a maior casa do condomínio.');
  if (P && P.n >= 4) abertura.push(`Acabamento de alto padrão${P.n === 5 ? ', com projeto assinado' : ''}.`);
  L.push(abertura.join(' '));
  L.push('');

  // Ficha
  L.push('O imóvel');
  if (ok(area)) L.push(`• ${fmt0(area)} m² de área construída${ok(num(im.areaTotal)) && num(im.areaTotal) > area ? ` (${fmt0(num(im.areaTotal))} m² de área total)` : ''}`);
  if (ok(quartos)) L.push(`• ${plural(quartos, 'quarto', 'quartos')}${ok(suites) && suites > 0 ? (suites === quartos ? ', todos suítes' : `, sendo ${plural(suites, 'suíte', 'suítes')}`) : ''}`);
  if (ok(banh)) L.push(`• ${plural(banh, 'banheiro', 'banheiros')}`);
  if (ok(vagas) && vagas > 0) L.push(`• ${plural(vagas, 'vaga', 'vagas')} de garagem${im.tipoVaga && /livre/i.test(im.tipoVaga) ? ' livres' : ''}`);
  if (!casa && ok(num(im.andar))) L.push(`• ${num(im.andar)}º andar`);
  if (vista?.id === 'definitiva') L.push('• Vista definitiva para mar, lagoa ou reserva');
  else if (vista?.id === 'parcial') L.push('• Vista para área verde');
  if (im.dependencia === 'sim') L.push('• Dependência completa');
  L.push('');

  if (difs.length) {
    L.push('Diferenciais');
    difs.forEach((d) => L.push(`• ${d}`));
    L.push('');
  }

  // Localização: só o que é seguro afirmar
  const locTxt = [];
  if (micro && im.bairro) locTxt.push(`${micro}, ${im.bairro}${im.cidade ? ` (${im.cidade.replace('/RJ', '')})` : ''}.`);
  if (/canal de marapendi/i.test(obs)) locTxt.push('Condomínio de frente para o canal de Marapendi.');
  if (locTxt.length) { L.push('Localização'); L.push(locTxt.join(' ')); L.push(''); }

  // Valores
  L.push('Valores');
  L.push(`• ${loc ? 'Aluguel' : 'Venda'}: ${ok(preco) ? brl(preco) + (loc ? '/mês' : '') : 'sob consulta'}`);
  if (ok(cond)) L.push(`• Condomínio: ${brl(cond)}/mês`);
  if (ok(iptu)) L.push(`• IPTU: ${brl(iptu)}/mês${ok(cota) ? ` (cota única ${brl(cota)}/ano)` : ''}`);
  if (loc && ok(preco)) L.push(`• Total mensal: ${brl(preco + (ok(cond) ? cond : 0) + (ok(iptu) ? iptu : 0))}`);
  L.push('');
  L.push('Agende sua visita com a J. Tavares.');

  const texto = L.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { titulo, texto, difs };
}

/** Preço sugerido para anunciar e a posição de um preço frente à faixa avaliada. */
export function posicaoPreco(preco, R) {
  if (!ok(preco) || !R || !ok(R.valorCentral)) return null;
  const d = preco / R.valorCentral - 1;
  return { d, sit: preco < R.inf ? 'abaixo' : preco > R.sup ? 'acima' : 'dentro' };
}
