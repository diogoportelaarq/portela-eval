// Catálogo inicial de microrregiões e condomínios (sugestão editável pelo avaliador).
// Agrupamentos de mercado usados na prática de corretagem — NÃO são divisões oficiais da Prefeitura.

const m = (id, nome, desc, condos = []) => ({ id, nome, desc, condos });

export const CATALOGO_PADRAO = {
  versao: 1,
  regioes: [
    {
      id: 'barra', nome: 'Barra da Tijuca', micros: [
        m('jardim-oceanico', 'Jardim Oceânico', 'Do canal da Joatinga ao início da Av. Lúcio Costa; metrô Jardim Oceânico', ['All Jardim Oceânico', 'Saint Tropez', 'Port Salut', 'Jardim Oceânico (Zaco Paraná)']),
        m('tijucamar', 'Tijucamar', 'Ruas internas entre o Jardim Oceânico e a Av. Ayrton Senna'),
        m('barrinha', 'Barrinha', 'Entorno da Av. Gilberto Amado / canal de Marapendi, início da Barra'),
        m('orla', 'Orla — Av. Lúcio Costa', 'Prédios com frente para a praia', ['Waterways', 'Barramares', 'Acquabella', 'Summer Palace']),
        m('quadra-praia', 'Quadra da praia — Av. Prefeito Dulcídio Cardoso', 'Segunda avenida paralela à praia, sem frente para o mar', ['Mandala', 'Rosa da Praia']),
        m('peninsula', 'Península', 'Bairro planejado entre a Av. das Américas e a Lagoa da Tijuca', ['Saint Martin', 'Soul Península', 'Península (outros)']),
        m('americas-inicio', 'Av. das Américas — trecho inicial (km 1 a 5)', 'Barra Shopping, Downtown, Américas Park, entorno da Av. Ayrton Senna', ['Americas Park', 'Alfa Barra']),
        m('nova-ipanema', 'Nova Ipanema / Novo Leblon', 'Grandes condomínios da Av. das Américas (meio da Barra)', ['Nova Ipanema', 'Novo Leblon']),
        m('marapendi', 'Marapendi / Bosque Marapendi', 'Entre a Av. das Américas e a Lagoa de Marapendi', ['Mundo Novo', 'La Place']),
        m('reserva', 'Reserva / Golfe Olímpico', 'Final da Barra, entorno do Campo de Golfe Olímpico'),
        m('barra-olimpica', 'Barra Olímpica (Abelardo Bueno / Rio 2)', 'Av. Embaixador Abelardo Bueno — submercado próprio, preços mais baixos', ['Rio 2', 'Cidade Jardim']),
        m('ilha-pura', 'Ilha Pura / Parque Olímpico', 'Av. Ator José Wilker e entorno', ['Ilha Pura', 'Soho Residence']),
      ],
    },
    {
      id: 'zona-sul', nome: 'Zona Sul', micros: [
        m('leblon', 'Leblon'), m('ipanema', 'Ipanema'), m('lagoa', 'Lagoa'), m('gavea', 'Gávea'), m('jardim-botanico', 'Jardim Botânico'),
        m('humaita', 'Humaitá'), m('botafogo', 'Botafogo'), m('urca', 'Urca'), m('copacabana', 'Copacabana'), m('leme', 'Leme'),
        m('flamengo', 'Flamengo'), m('laranjeiras', 'Laranjeiras'), m('cosme-velho', 'Cosme Velho'), m('sao-conrado', 'São Conrado'),
      ],
    },
    { id: 'outras', nome: 'Outras regiões', micros: [m('recreio', 'Recreio dos Bandeirantes'), m('itanhanga', 'Itanhangá'), m('joa', 'Joá')] },
  ],
};

export const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

export function todasMicros(cat) {
  const out = [];
  for (const r of cat?.regioes || []) for (const mi of r.micros || []) out.push({ ...mi, regiaoId: r.id, regiaoNome: r.nome });
  return out;
}

export function acharMicro(cat, id) {
  if (!id) return null;
  return todasMicros(cat).find((x) => x.id === id) || null;
}

export const nomeMicro = (cat, id) => acharMicro(cat, id)?.nome || '';

/** Sugere a microrregião a partir do nome do condomínio (se estiver no catálogo). */
export function sugerirMicro(cat, edificio) {
  const n = norm(edificio);
  if (n.length < 3) return null;
  for (const mi of todasMicros(cat)) {
    if ((mi.condos || []).some((c) => { const k = norm(c); return k && (n === k || (k.length >= 5 && n.includes(k))); })) return mi.id;
  }
  return null;
}

/** Acha a microrregião pelo nome digitado (importação em lote). */
export function microPorNome(cat, nome) {
  const n = norm(nome);
  if (!n) return '';
  const ms = todasMicros(cat);
  const exato = ms.find((x) => norm(x.nome) === n || x.id === nome);
  if (exato) return exato.id;
  const parcial = ms.find((x) => norm(x.nome).includes(n) || n.includes(norm(x.nome).slice(0, 8)));
  return parcial ? parcial.id : '';
}

export const slug = (t) => norm(t).slice(0, 30) || 'micro-' + Math.random().toString(36).slice(2, 6);
