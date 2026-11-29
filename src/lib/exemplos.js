// Amostra de demonstração (valores ilustrativos — substituir por dados reais pesquisados).
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

export function novaAmostra(p = {}) {
  return {
    id: uid(), micro: '', edificio: '', bloco: '', coluna: '', bairro: '', tipo: 'Apartamento Tipo', area: '', valor: '', andar: '', vagas: '', padrao: '', fonte: '',
    natureza: 'oferta', vista: '', orientacao: '', obs: '', vistoriado: false,
    status: 'pendente', checks: { fonte: false, area: false, tipologia: false }, overrides: {}, criadoEm: new Date().toISOString(), exemplo: false,
    ...p,
  };
}

const aprovado = { status: 'aprovado', checks: { fonte: true, area: true, tipologia: true } };

export function exemplos() {
  return [
    novaAmostra({ ...aprovado, exemplo: true, micro: 'peninsula', edificio: 'Ed. Mirante do Parque (Península)', bairro: 'Barra da Tijuca', area: '118', valor: '1.690.000', andar: '10', vagas: '2', padrao: '3', vista: 'parcial', orientacao: 'leste', fonte: 'Exemplo demonstrativo — portal de anúncios' }),
    novaAmostra({ ...aprovado, exemplo: true, micro: 'barra-olimpica', edificio: 'Ed. Bosque Marapendi (Rio 2)', bairro: 'Barra da Tijuca', area: '125', valor: '1.480.000', andar: '6', vagas: '2', padrao: '3', vista: 'interna', orientacao: 'sul', fonte: 'Exemplo demonstrativo — portal de anúncios' }),
    novaAmostra({ ...aprovado, exemplo: true, micro: 'jardim-oceanico', edificio: 'Ed. Green Park (Jardim Oceânico)', bairro: 'Barra da Tijuca', area: '112', valor: '1.640.000', andar: '12', vagas: '2', padrao: '4', vista: 'parcial', orientacao: 'norte', fonte: 'Exemplo demonstrativo — imobiliária parceira' }),
    novaAmostra({ ...aprovado, exemplo: true, micro: 'quadra-praia', edificio: 'Ed. Varandas do Mandala', bairro: 'Barra da Tijuca', area: '130', valor: '1.520.000', andar: '4', vagas: '2', padrao: '2', vista: 'parcial', orientacao: 'sul', fonte: 'Exemplo demonstrativo — portal de anúncios' }),
    novaAmostra({ exemplo: true, micro: 'orla', edificio: 'Ed. Barra Summer (Av. Lúcio Costa)', bairro: 'Barra da Tijuca', area: '12', valor: '1.550.000', andar: '7', vagas: '1', padrao: '3', vista: 'parcial', orientacao: 'sul', fonte: 'Exemplo demonstrativo — área provavelmente digitada errada (120 m²?)' }),
  ];
}
