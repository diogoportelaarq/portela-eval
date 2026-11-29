import React, { forwardRef } from 'react';
import { PADROES } from '../lib/constants.js';
import { nomeMicro } from '../lib/catalogo.js';
import { brl, fmt0, fmt2, pct1, num, money, ok, dataBR, calcRentab } from '../lib/calc.js';
import { codigoDoc } from './Laudo.jsx';
import GraficoSerie from './GraficoSerie.jsx';

const v = (x, suf = '') => (x !== undefined && x !== null && String(x).trim() !== '' ? `${x}${suf}` : '—');
const arred = (x, passo) => (ok(x) ? Math.floor(x / passo) * passo : NaN);
const redondo = (x, passo) => (ok(x) ? Math.round(x / passo) * passo : NaN);

export const ESTRATEGIA_PADRAO = [
  'Um anúncio único, com fotos profissionais e preço coerente com o mercado, transmite segurança ao comprador ou inquilino. O mesmo imóvel anunciado por várias imobiliárias, com fotos e preços diferentes, costuma passar a impressão de imóvel encalhado e abre espaço para contrapropostas agressivas.',
  'Com exclusividade, a J. Tavares assume o plano completo de divulgação (portais, carteira de clientes e rede de corretores parceiros), filtra os interessados antes das visitas e conduz a negociação com base neste estudo.',
].join('\n\n');

function linhaPos(preco, R) {
  if (!ok(preco) || !ok(R.valorCentral)) return null;
  const sit = preco < R.inf ? 'abaixo' : preco > R.sup ? 'acima' : 'dentro';
  return { sit, d: preco / R.valorCentral - 1 };
}

/** Estudo de mercado em linguagem simples, para apresentar ao proprietário. */
const EstudoProprietario = forwardRef(function EstudoProprietario({ state, analise: A, analiseLoc: L }, ref) {
  const im = state.imovel;
  const P = PADROES.find((p) => p.n === Number(state.padrao));
  const area = num(im.areaPrivativa);
  const cond = money(im.condominio), iptu = money(im.iptu), cota = money(im.iptuCotaUnica);
  const iptuMes = ok(cota) ? cota / 12 : iptu;
  const custoMes = (ok(cond) ? cond : 0) + (ok(iptuMes) ? iptuMes : 0);
  const temVenda = ok(A.res.valorCentral), temLoc = ok(L.res.valorCentral);
  const R = temVenda && temLoc ? calcRentab(state, A, L) : null;
  const pv = money(im.precoPretendido), pl = money(im.aluguelPretendido);
  const posV = linhaPos(pv, A.res), posL = linhaPos(pl, L.res);
  const sugV = arred(A.res.sup, 10000), sugL = arred(L.res.sup, 100);
  const perdaMes = (temLoc ? L.res.valorArredondado : 0) + custoMes;
  const mesmo = (s) => im.edificio && s.edificio && s.edificio.trim().toLowerCase() === im.edificio.trim().toLowerCase();
  const conc = (X) => [...X.aprovadas].sort((a, b) => (mesmo(b.s) - mesmo(a.s)) || (a.vb - b.vb)).slice(0, 10);
  const estrategia = (state.conclusao.obsProprietario || '').trim() || ESTRATEGIA_PADRAO;
  const mercado = state.mercado || {};
  const txtPos = (pos, R, loc) => {
    if (!pos) return null;
    if (pos.sit === 'dentro') return `está dentro da faixa de mercado (${pct1(pos.d * 100)} em relação ao valor central).`;
    if (pos.sit === 'acima') return `está ${pct1((pos.d) * 100)} acima do valor central e ${pct1(((loc ? pl : pv) / R.sup - 1) * 100)} acima do limite superior da faixa. Nesse nível o imóvel tende a ficar mais tempo anunciado, perde destaque nos portais e atrai contrapropostas bem abaixo do pedido.`;
    return `está abaixo da faixa de mercado (${pct1(pos.d * 100)} em relação ao valor central): há espaço para pedir mais.`;
  };

  const Tabela = ({ X, loc }) => (
    <table>
      <thead><tr><th style={{ textAlign: 'left' }}>Imóvel comparável</th><th>Área m²</th><th>{loc ? 'Aluguel R$' : 'Preço R$'}</th><th>R$/m²{loc ? '/mês' : ''}</th></tr></thead>
      <tbody>
        {conc(X).map((l) => (
          <tr key={l.s.id} style={mesmo(l.s) ? { background: '#fff7ed' } : undefined}>
            <td>{l.s.edificio || '—'}{mesmo(l.s) ? ' (mesmo condomínio)' : ''}<div className="muted" style={{ fontSize: 8.5 }}>{nomeMicro(state.catalogo, l.s.micro) || l.s.bairro || ''} · {l.s.natureza === 'transacao' ? (loc ? 'locado' : 'vendido') : 'em oferta'}{l.s.acessoEm ? ` · acesso em ${dataBR(l.s.acessoEm)}` : ''}</div>{/^https?:/i.test(l.s.fonte || '') && <div style={{ fontSize: 7.5, wordBreak: 'break-all', color: '#555' }}>{l.s.fonte}</div>}</td>
            <td className="n">{fmt0(num(l.s.area))}</td>
            <td className="n">{fmt0(money(l.s.valor))}</td>
            <td className="n">{loc ? fmt2(l.vb) : fmt0(l.vb)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div ref={ref} className="laudo" id="laudo">
      <div className="laudo-sheet">
        <div className="pdf-block">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '2px solid #14181f', paddingBottom: 8, marginBottom: 10, gap: 12 }}>
            <div>
              <div style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10.5, letterSpacing: '.12em', color: '#444' }}>J. TAVARES · PORTELA EVAL</div>
              <h1>ESTUDO DE MERCADO PARA O PROPRIETÁRIO</h1>
              <div className="muted small">Resumo da avaliação em linguagem direta, para apoiar a decisão de preço e de comercialização</div>
            </div>
            <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
              <div className="tag">{codigoDoc(state)}-P</div>
              <div className="small muted" style={{ marginTop: 3 }}>{dataBR(im.dataVistoria)}</div>
            </div>
          </div>
          <section>
            <div className="kv">
              <div className="full"><span className="k">Imóvel</span>{im.edificio || '—'}{im.unidade ? ` — ${im.unidade}` : ''} · {v(im.bairro)}</div>
              <div><span className="k">Tipologia / Área</span>{im.tipologia} · {fmt0(area)} m²</div>
              <div><span className="k">Quartos / Vagas</span>{v(im.quartos)} ({v(im.suites, ' suítes')}) · {v(im.vagas)} vagas</div>
              <div><span className="k">Padrão</span>{P ? P.nome : '—'}</div>
              <div><span className="k">Proprietário</span>{v(im.solicitante)}</div>
            </div>
          </section>
        </div>

        <div className="pdf-block">
          <section>
            <h2>1. QUANTO O MERCADO PAGA HOJE</h2>
            <div className="faixa" style={{ marginBottom: 8 }}>
              <div><div className="small muted">Venda: faixa de mercado</div><div style={{ fontSize: 14, fontWeight: 700 }}>{temVenda ? `${brl(redondo(A.res.inf, 10000))} a ${brl(redondo(A.res.sup, 10000))}` : '—'}</div></div>
              <div className="central"><div className="small" style={{ opacity: 0.8 }}>Venda: valor central</div><div style={{ fontSize: 18, fontWeight: 700 }}>{brl(A.res.valorArredondado)}</div></div>
              <div><div className="small muted">R$/m²</div><div style={{ fontSize: 14, fontWeight: 700 }}>{ok(A.media) ? `R$ ${fmt0(A.media)}` : '—'}</div></div>
            </div>
            <div className="faixa" style={{ marginBottom: 8 }}>
              <div><div className="small muted">Aluguel: faixa de mercado</div><div style={{ fontSize: 14, fontWeight: 700 }}>{temLoc ? `${brl(redondo(L.res.inf, 100))} a ${brl(redondo(L.res.sup, 100))}` : '—'}</div></div>
              <div className="central"><div className="small" style={{ opacity: 0.8 }}>Aluguel: valor central</div><div style={{ fontSize: 18, fontWeight: 700 }}>{temLoc ? `${brl(L.res.valorArredondado)}/mês` : '—'}</div></div>
              <div><div className="small muted">Rentabilidade bruta</div><div style={{ fontSize: 14, fontWeight: 700 }}>{R?.linhas?.find((x) => x.id === 'aval') ? `${pct1(R.linhas.find((x) => x.id === 'aval').r)} ao ano` : '—'}</div></div>
            </div>
            <p className="small">Valores obtidos pelo método comparativo da ABNT NBR 14.653, com {A.n} imóveis comparáveis de venda e {L.n} de locação, ajustados às diferenças de área, padrão e vagas. A faixa de ±{state.cfg.arbitrioPct}% em torno do valor central é a margem técnica admitida pela norma.</p>
          </section>
        </div>

        {state.cfg.graficoFipezap !== false && (
          <div className="pdf-block">
            <section>
              <GraficoSerie tipo="ambos" titulo="Como os preços anunciados evoluíram no Rio de Janeiro (R$/m²)" />
            </section>
          </div>
        )}

        {(posV || posL) && (
          <div className="pdf-block">
            <section>
              <h2>2. A SUA PRETENSÃO FRENTE AO MERCADO</h2>
              {posV && <p><b>Venda a {brl(pv)}</b>: {txtPos(posV, A.res, false)}</p>}
              {posL && <p><b>Aluguel a {brl(pl)}/mês</b>: {txtPos(posL, L.res, true)}</p>}
              {R?.linhas?.find((x) => x.id === 'pa') && ok(pl) && <p className="small">Para comparação: {brl(pl)} por mês equivale a {pct1(R.linhas.find((x) => x.id === 'pa').r)} ao ano sobre o valor de venda avaliado; o mercado da região costuma pagar entre {fmt2(R.mn)}% e {fmt2(R.mx)}% ao ano.</p>}
            </section>
          </div>
        )}

        <div className="pdf-block">
          <section>
            <h2>{posV || posL ? '3' : '2'}. PREÇO RECOMENDADO PARA ANUNCIAR</h2>
            <table>
              <tbody>
                {temVenda && <tr><th style={{ textAlign: 'left' }}>Venda</th><td>Anunciar até <b>{brl(sugV)}</b>, com expectativa de fechamento próxima de {brl(A.res.valorArredondado)}.</td></tr>}
                {temLoc && <tr><th style={{ textAlign: 'left' }}>Locação</th><td>Anunciar até <b>{brl(sugL)}/mês</b>, com expectativa de fechamento próxima de {brl(L.res.valorArredondado)}/mês.</td></tr>}
              </tbody>
            </table>
            <p className="small">O teto sugerido é o limite superior da faixa de mercado. Acima dele, o anúncio compete com imóveis maiores ou mais bem localizados pelo mesmo preço.</p>
          </section>
        </div>

        {custoMes > 0 && (
          <div className="pdf-block">
            <section>
              <h2>{posV || posL ? '4' : '3'}. QUANTO CUSTA O IMÓVEL PARADO</h2>
              <table>
                <tbody>
                  {ok(cond) && <tr><th style={{ textAlign: 'left' }}>Condomínio</th><td className="n">{brl(cond)}/mês</td></tr>}
                  {ok(iptuMes) && <tr><th style={{ textAlign: 'left' }}>IPTU{ok(cota) ? ' (cota única ÷ 12)' : ''}</th><td className="n">{brl(iptuMes)}/mês</td></tr>}
                  {temLoc && <tr><th style={{ textAlign: 'left' }}>Aluguel que deixa de entrar</th><td className="n">{brl(L.res.valorArredondado)}/mês</td></tr>}
                  <tr><th style={{ textAlign: 'left' }}>Custo de cada mês sem negócio</th><td className="n"><b>{brl(perdaMes)}</b></td></tr>
                  <tr><th style={{ textAlign: 'left' }}>Em 6 meses</th><td className="n"><b>{brl(perdaMes * 6)}</b></td></tr>
                </tbody>
              </table>
              <p className="small">Um preço acima do mercado que alonga o prazo em poucos meses costuma custar mais do que a diferença que se esperava ganhar no preço.</p>
            </section>
          </div>
        )}

        {temVenda && A.aprovadas.length > 0 && (
          <div className="pdf-block">
            <section>
              <h2>A CONCORRÊNCIA: IMÓVEIS COMPARÁVEIS À VENDA</h2>
              <Tabela X={A} loc={false} />
            </section>
          </div>
        )}
        {temLoc && L.aprovadas.length > 0 && (
          <div className="pdf-block">
            <section>
              <h2>A CONCORRÊNCIA: IMÓVEIS COMPARÁVEIS PARA ALUGAR</h2>
              <Tabela X={L} loc />
              {(mercado.liquidez || mercado.obs) && <p className="small" style={{ marginTop: 6 }}>{mercado.liquidez ? `Liquidez do segmento: ${mercado.liquidez.toLowerCase()}. ` : ''}{mercado.obs || ''}</p>}
            </section>
          </div>
        )}

        <div className="pdf-block">
          <section>
            <h2>NOSSA RECOMENDAÇÃO</h2>
            <p style={{ whiteSpace: 'pre-wrap' }}>{estrategia}</p>
            <p className="small muted" style={{ marginTop: 8 }}>Este estudo resume a análise de mercado feita pela J. Tavares e não é um laudo de avaliação. Os valores refletem a data de referência e os dados de mercado disponíveis nela.</p>
            <div className="assin avoid-break" style={{ marginTop: 14 }}>
              <div><b>{v(im.responsavel)}</b><br />J. Tavares</div>
              <div><b>Ciente — Proprietário</b><br />Nome: ______________________<br />Data: ____/____/______</div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
});

export default EstudoProprietario;
