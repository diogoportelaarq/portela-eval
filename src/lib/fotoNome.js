// Deduz legenda e categoria da foto a partir do nome do arquivo (ex.: "09 - Cozinha - ilha com cooktop.jpg").
const GENERICO = /^(img|dsc|dcim|pxl|photo|foto|image|imagem|screenshot|captura|whatsapp|wa\d|snapchat|signal)[\s_-]?[\d_-]*|^[\d\s_.-]+$/i;

const REGRAS = [
  [/banheir|lavabo|banho|banheira|sanit/i, 'Banheiros'],
  [/cozinha|servi[cç]o|lavanderia|copa/i, 'Cozinha / Área de Serviço'],
  [/piscina|quintal|fundos|jardim|lazer|gourmet|churrasq|garagem|externa|deck|spa|sauna|corredor lateral|playground/i, 'Área Externa / Lazer / Garagem'],
  [/varanda|terra[cç]o|sacada|vista|rooftop/i, 'Varanda / Vista'],
  [/su[ií]te|quarto|closet|dormit/i, 'Suítes / Quartos'],
  [/sala|estar|jantar|living|sal[aã]o|escada|hall|home|escrit/i, 'Sala de Estar / Jantar'],
  [/fachada|frente|entorno|rua|portaria/i, 'Fachada / Entorno'],
  [/quadro|el[eé]tric|hidr[aá]ulic|detalhe|infra|medidor|ar.condicionado|split/i, 'Infraestrutura / Detalhe Técnico'],
];

export function legendaDoArquivo(nome) {
  const base = String(nome || '').replace(/\.[a-z0-9]{2,5}$/i, '').replace(/[_]+/g, ' ').trim();
  if (!base || GENERICO.test(base)) return '';
  return base.replace(/^\d{1,3}\s*[-–.)]\s*/, '').replace(/\s{2,}/g, ' ').trim();
}

// Vale a palavra que aparece primeiro: "Varanda da suíte" é varanda; "Suíte com varanda" é suíte.
export function categoriaDoTexto(texto) {
  let melhor = null;
  for (const [re, cat] of REGRAS) {
    const m = String(texto || '').match(re);
    if (m && (melhor === null || m.index < melhor.i)) melhor = { i: m.index, cat };
  }
  return melhor ? melhor.cat : '';
}
