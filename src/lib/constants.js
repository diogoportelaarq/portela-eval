export const APP_VERSION = '1.0.0';

export const RESPONSAVEL_PADRAO = 'Diogo Portela — Arquitetura e Urbanismo | Consultor Imobiliário na J. Tavares';
// Textos antigos de responsável que atribuíam um título que o autor ainda não tem: trocados ao abrir o registro.
export const RESPONSAVEIS_ANTIGOS = ['Diogo Portela — Arquiteto / Consultor J. Tavares', 'Diogo Portela — Graduando em Arquitetura e Urbanismo | Consultor Imobiliário J. Tavares', 'Diogo Portela — Graduando em Arquitetura e Urbanismo | Consultor Imobiliário na J. Tavares'];

export const FINALIDADES = ['Captação', 'Estudo de Mercado', 'Avaliação Patrimonial'];

export const MODOS = {
  dossie: 'Estudo mercadológico para validação da gerência J. Tavares',
  laudo: 'Laudo de avaliação assinado por responsável técnico habilitado',
};

export const TIPOLOGIAS = ['Apartamento Tipo', 'Cobertura Linear', 'Cobertura Duplex/Triplex', 'Garden', 'Casa em Condomínio'];

export const TIPOS_VAGA = ['Livres', 'Presas', 'Cobertas'];

export const ORIENTACOES = [
  { id: 'leste', label: 'Leste/Nordeste (Sol da Manhã)', curto: 'L/NE' },
  { id: 'norte', label: 'Norte/Noroeste (Sol Baixo Inverno / Tarde Verão)', curto: 'N/NO' },
  { id: 'sul', label: 'Sul/Sudeste (Vista Lagoa/Mar - Fresco)', curto: 'S/SE' },
  { id: 'oeste', label: 'Oeste (Sol da Tarde Intenso)', curto: 'O' },
];

export const VISTAS = [
  { id: 'definitiva', label: 'Definitiva Mar / Lagoa / Reserva', curto: 'Definitiva' },
  { id: 'parcial', label: 'Parcial / Praça Arborizada', curto: 'Parcial' },
  { id: 'interna', label: 'Interna Condomínio', curto: 'Interna' },
  { id: 'devassada', label: 'Devassada / Rua Ruidosa', curto: 'Devassada' },
];

export const CHECKLIST = [
  { id: 'eletrica', label: 'Quadro elétrico modernizado' },
  { id: 'split', label: 'Infraestrutura pronta para Split' },
  { id: 'esquadrias', label: 'Esquadrias com boa vedação termoacústica' },
  { id: 'integracao', label: 'Potencial de integração (planta sem paredes estruturais bloqueando)' },
  { id: 'ventilacao', label: 'Ventilação cruzada' },
];

export const PADROES = [
  { n: 1, nome: 'Original de Época', sub: 'Necessita Retrofit Total', desc: 'Instalações originais, esquadrias antigas, demanda atualização elétrica, hidráulica e revestimentos.' },
  { n: 2, nome: 'Conservado / Semirreformado', sub: 'Atualizações pontuais', desc: 'Boa manutenção, atualizações pontuais (cozinha ou banheiros), sem modernização arquitetônica integral.' },
  { n: 3, nome: 'Reformado / Pronto para Morar', sub: 'Infraestrutura resolvida', desc: 'Planta atualizada, infraestrutura de elétrica e split resolvidas, acabamentos contemporâneos em bom estado.' },
  { n: 4, nome: 'Semi-Luxo', sub: 'Interiores de alto padrão', desc: 'Padrão elevado com projeto de interiores bem executado, marcenaria planejada de alta qualidade, iluminação em LED, integração de ambientes, climatização completa e acabamentos nobres (porcelanatos grandes formatos, bancadas em quartzo/mármore), sem automação integral ou assinatura de grife.' },
  { n: 5, nome: 'Luxo Assinado / Alto Padrão', sub: 'Projeto assinado', desc: 'Projeto arquitetônico assinado, materiais nobres exclusivos, automação residencial, esquadrias de alta performance termoacústica e acabamento impecável.' },
];

export const CATEGORIAS_FOTO = [
  'Fachada / Entorno',
  'Sala de Estar / Jantar',
  'Varanda / Vista',
  'Cozinha / Área de Serviço',
  'Suítes / Quartos',
  'Banheiros',
  'Área Externa / Lazer / Garagem',
  'Infraestrutura / Detalhe Técnico',
];

export const DESEMPENHO = ['Aquecido', 'Normal', 'Recessivo'];
export const LIQUIDEZ = ['Alta', 'Média', 'Baixa'];

// Coeficientes de homogeneização (parâmetros do avaliador — editáveis no app)
export const CFG_PADRAO = {
  fOferta: 0.9,
  fOfertaLoc: 0.95, // locação: margem de negociação menor que na venda (critério adotado)
  rendaRef: { min: 4.5, max: 7 }, // % a.a. bruto — critério adotado: FipeZap Brasil 6,14% (jul/2026) e anúncio venda+locação Rio Mar Classic 6,25%; calibrar
  coefPadrao: { 1: 0.75, 2: 0.88, 3: 1.0, 4: 1.12, 5: 1.25 },
  coefVista: { definitiva: 1.1, parcial: 1.0, interna: 0.95, devassada: 0.9 },
  coefOrient: { leste: 1.03, norte: 1.0, sul: 1.01, oeste: 0.96 },
  andarPct: 0.5, // % por pavimento
  andarTeto: 20, // pavimento a partir do qual não há mais acréscimo
  vagaPct: 5, // % por vaga
  vagaTeto: 10, // vagas acima disso não somam valor
  usarVistaOrient: true, // aplicar fatores de vista e insolação
  fatorArea: false, // fator área (Abunahman): (Aelem/Aaval)^n, n = 1/8 até 30% de diferença, 1/4 acima
  saneamentoPct: 30,
  arbitrioPct: 15,
};

export const PRESSUPOSTOS_PADRAO = [
  'As informações documentais (áreas, matrícula, IPTU) foram fornecidas pelo solicitante e/ou obtidas em fontes públicas, sendo presumidas verdadeiras; não foi realizada análise jurídica da documentação.',
  'A vistoria foi visual e não destrutiva, sem ensaios ou investigação de vícios ocultos.',
  'Os dados de mercado são predominantemente ofertas públicas, homogeneizadas pelo fator oferta; o valor estimado refere-se à data da vistoria e às condições de mercado então vigentes.',
  'O imóvel foi considerado livre e desembaraçado de ônus, dívidas ou pendências condominiais e fiscais.',
].join('\n');

/** O laudo só pode ser emitido com um responsável técnico habilitado (nome e registro CAU, CREA ou CRECI/CNAI). */
export const podeLaudo = (im) => !!(String(im?.habilitado || '').trim() && String(im?.registro || '').trim());
export const modoEfetivo = (im) => (im?.modo === 'laudo' && podeLaudo(im) ? 'laudo' : 'dossie');
