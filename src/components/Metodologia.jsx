import React from 'react';
import { brl, fmt0, fmt2, fmt3, num, money, ok } from '../lib/calc.js';

/**
 * Explica a escolha do método (NBR 14.653) e mostra o cálculo passo a passo com um dado real da amostra.
 * A: resultado de analisar(); loc: true para locação.
 */
export default function Metodologia({ A, area, loc, cfg, numero, tipologia = 'imóveis', bairro = 'na região' }) {
  const ex = A.usados[0];
  const fu = (x) => (loc ? `R$ ${fmt2(x)}/m²/mês` : `R$ ${fmt0(x)}/m²`);
  const fatores = ex ? [
    ['Fof', 'oferta', ex.f.of], ['Fpc', 'padrão e conservação', ex.f.pc], ['Fav', cfg.usarVistaOrient === false ? 'andar' : 'andar, vista e insolação', ex.f.av], ['Fvg', 'vagas', ex.f.vg],
    ...(cfg.fatorArea ? [['Far', 'área', ex.f.ar]] : []),
  ] : [];
  return (
    <>
      <div className="pdf-block">
        <section>
          <h3>{numero ? `${numero} ` : ''}Por que o Método Comparativo Direto</h3>
          <p>A ABNT NBR 14.653-1 e a NBR 14.653-2 reconhecem quatro métodos para identificar o valor de um bem. A escolha depende da natureza do imóvel, da finalidade e, principalmente, dos dados disponíveis no mercado:</p>
          <table>
            <thead><tr><th style={{ textAlign: 'left', width: '24%' }}>Método</th><th style={{ textAlign: 'left' }}>Como funciona e quando se aplica</th><th style={{ width: '13%' }}>Usado aqui?</th></tr></thead>
            <tbody>
              <tr><td><b>Comparativo direto de dados de mercado</b></td><td>Compara o imóvel com outros semelhantes ofertados ou negociados na mesma região, corrigindo as diferenças por fatores. É o método preferencial da norma quando existe mercado ativo com dados comparáveis.</td><td style={{ textAlign: 'center' }}><b>Sim</b></td></tr>
              <tr><td>Evolutivo</td><td>Soma o valor do terreno ao custo de reconstruir a edificação, descontada a depreciação, e aplica um fator de comercialização. Indicado quando não há dados de mercado suficientes ou para imóveis atípicos.</td><td style={{ textAlign: 'center' }}>Não</td></tr>
              <tr><td>Involutivo</td><td>Estima o valor de um terreno ou gleba a partir do empreendimento hipotético mais rentável que nele se poderia construir. Indicado para áreas a incorporar ou lotear.</td><td style={{ textAlign: 'center' }}>Não</td></tr>
              <tr><td>Capitalização da renda</td><td>Calcula o valor presente da renda que o imóvel gera ao longo do tempo. Indicado para imóveis de renda, como shoppings, hotéis e lajes corporativas.</td><td style={{ textAlign: 'center' }}>Não</td></tr>
            </tbody>
          </table>
          <p style={{ marginTop: 6 }}>Neste caso há {A.contagem.aprovados} {loc ? 'imóveis para locação' : 'imóveis à venda'} semelhantes, pesquisados e conferidos na região, o que permite aplicar o método comparativo direto. O evolutivo não foi usado porque o mercado de {String(tipologia).toLowerCase()} em {bairro} tem dados comparáveis suficientes e porque o custo de construção não reflete, sozinho, o preço que o mercado paga pela localização e pelo padrão.</p>
        </section>
      </div>
      {ex && (
        <div className="pdf-block">
          <section>
            <h3>Como o valor foi calculado, passo a passo</h3>
            <ol style={{ margin: '0 0 6px', paddingLeft: 18 }}>
              <li style={{ marginBottom: 3 }}><b>Valor por metro quadrado de cada dado.</b> Divide-se o preço pela área. Exemplo, dado “{ex.s.edificio}”: {brl(money(ex.s.valor))} ÷ {fmt0(num(ex.s.area))} m² = <b>{fu(ex.vb)}</b>.</li>
              <li style={{ marginBottom: 3 }}><b>Correção das diferenças.</b> O valor por m² é multiplicado por fatores que ajustam o dado às características do imóvel avaliado: {fatores.map(([k, n, x], i) => <span key={k}>{i ? '; ' : ''}{k} ({n}) = {fmt3(x)}</span>)}. Produto dos fatores = {fmt3(ex.f.prod)}. Resultado: {fu(ex.vb)} × {fmt3(ex.f.prod)} = <b>{fu(ex.vh)}</b>.</li>
              <li style={{ marginBottom: 3 }}><b>Média e saneamento.</b> O mesmo é feito com todos os dados. Os valores que se afastam mais de {fmt0(num(cfg.saneamentoPct))}% da média são retirados, e a média é recalculada até estabilizar. Restaram {A.n} dados, com média de <b>{ok(A.media) ? fu(A.media) : '—'}</b>.</li>
              <li style={{ marginBottom: 3 }}><b>Valor do imóvel.</b> Média × área do avaliando: {ok(A.media) ? fu(A.media) : '—'} × {fmt2(area)} m² = <b>{brl(A.res.valorCentral)}{loc ? '/mês' : ''}</b>.</li>
              <li><b>Faixa de valores.</b> A norma admite ±{cfg.arbitrioPct}% em torno do valor central: de {brl(A.res.inf)} a {brl(A.res.sup)}{loc ? ' por mês' : ''}.</li>
            </ol>
            <p className="small muted">A planilha completa, com os fatores de todos os dados, está na seção seguinte. A foto, o link e a data de acesso de cada dado estão no anexo de fichas dos dados de mercado.</p>
          </section>
        </div>
      )}
    </>
  );
}
