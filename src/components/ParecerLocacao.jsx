import React, { forwardRef } from 'react';
import Historico from './Historico.jsx';
import Metodologia from './Metodologia.jsx';
import GraficoSerie from './GraficoSerie.jsx';
import FichasAmostras, { auditarFontes } from './FichasAmostras.jsx';
import { MODOS, modoEfetivo, PADROES, ORIENTACOES, VISTAS } from '../lib/constants.js';
import { nomeMicro, acharMicro } from '../lib/catalogo.js';
import { brl, fmt0, fmt2, fmt3, pct1, num, money, ok, dataBR, extenso, semaforoCV, calcRentab } from '../lib/calc.js';
import { codigoDoc, ressalvas } from './Laudo.jsx';

const chunk = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out; };
const curto = (arr, id) => arr.find((x) => x.id === id)?.curto || '—';
const v = (x, suf = '') => (x !== undefined && x !== null && String(x).trim() !== '' ? `${x}${suf}` : '—');
const sitTxt = { dentro: 'dentro da faixa', abaixo: 'abaixo da faixa', acima: 'acima da faixa' };

/** Parecer de valor locativo — documento separado do laudo de venda. */
const ParecerLocacao = forwardRef(function ParecerLocacao({ state, analiseLoc: L, analise: A }, ref) {
  const im = state.imovel;
  const P = PADROES.find((p) => p.n === Number(state.padrao));
  const modo = modoEfetivo(im);
  const cod = codigoDoc(state) + '-L';
  const cond = money(im.condominio), iptu = money(im.iptu);
  const area = num(im.areaPrivativa);
  const cfg = state.cfg;
  const usadosIds = new Set(L.usados.map((l) => l.s.id));
  const idxDe = (id) => String(L.amostras.findIndex((x) => x.id === id) + 1).padStart(2, '0');
  const R = calcRentab(state, A, L);
  const pret = money(im.aluguelPretendido);
  const sitPret = ok(pret) && ok(L.res.valorCentral) ? (pret < L.res.inf ? 'abaixo' : pret > L.res.sup ? 'acima' : 'dentro') : null;
  const custoTotal = (ok(L.res.valorArredondado) ? L.res.valorArredondado : 0) + (ok(cond) ? cond : 0) + (ok(iptu) ? iptu : 0);
  const stateL = { ...state, amostras: L.amostras };
  const ress = ressalvas(stateL, L);
  const aud = auditarFontes(L.amostras);

  return (
    <div ref={ref} className="laudo" id="laudo">
      <div className="laudo-sheet">
        {aud.exemplos.length > 0 && <div className="pdf-block"><p style={{ background: '#fee2e2', border: '2px solid #b91c1c', color: '#7f1d1d', padding: '8px 10px', fontWeight: 700 }}>ATENÇÃO: este documento usa {aud.exemplos.length} dado(s) de exemplo do aplicativo, que não são anúncios reais. O resultado não tem validade e o documento não deve ser entregue a ninguém.</p></div>}
        <div className="pdf-block">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '2px solid #14181f', paddingBottom: 8, marginBottom: 10, gap: 12 }}>
            <div>
              <div style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10.5, letterSpacing: '.12em', color: '#444' }}>PORTELA EVAL · J. TAVARES</div>
              <h1>{modo === 'laudo' ? 'PARECER TÉCNICO DE VALOR LOCATIVO' : 'ESTUDO MERCADOLÓGICO DE VALOR LOCATIVO'}</h1>
              <div className="muted small">ABNT NBR 14.653-1 e NBR 14.653-2 · Método Comparativo Direto de Dados de Mercado aplicado a locação</div>
            </div>
            <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
              <div className="tag">{cod}</div>
              <div className="small muted" style={{ marginTop: 3 }}>{dataBR(im.dataVistoria)}</div>
            </div>
          </div>
          {modo === 'dossie' && <p className="small" style={{ background: '#f3f4f6', padding: '5px 8px', border: '1px solid #d1d5db' }}><b>Modo de emissão:</b> {MODOS.dossie}. Documento técnico interno, sujeito à validação da gerência antes de qualquer uso externo.</p>}
          <section>
            <h2>IDENTIFICAÇÃO</h2>
            <div className="kv">
              <div className="full"><span className="k">Imóvel avaliando</span>{im.edificio || 'Edifício não informado'}{im.bloco ? ` — ${im.bloco}` : ''}{im.unidade ? ` — Unidade ${im.unidade}` : ''}{im.andar ? ` — ${im.andar}º pavimento` : ''}</div>
              <div className="full"><span className="k">Região / Microrregião</span>{acharMicro(state.catalogo, im.micro) ? `${acharMicro(state.catalogo, im.micro).regiaoNome} — ${nomeMicro(state.catalogo, im.micro)}` : 'Não informada'}</div>
              <div className="full"><span className="k">Endereço</span>{v(im.endereco)} — {v(im.bairro)}, {v(im.cidade)}</div>
              <div><span className="k">Tipologia / Área privativa</span>{im.tipologia} · {fmt2(area)} m²</div>
              <div><span className="k">Padrão construtivo</span>{P ? `${P.n}/5 — ${P.nome}` : '—'}</div>
              <div><span className="k">Objetivo</span>Valor de mercado para locação (aluguel mensal)</div>
              <div><span className="k">Data de referência</span>{dataBR(im.dataVistoria)}</div>
              <div className="full"><span className="k">Elaborado por</span>{v(im.responsavel)}</div>
              {modo === 'laudo' && <div className="full"><span className="k">Responsável técnico habilitado</span>{im.habilitado} — {im.registro}</div>}
            </div>
          </section>
        </div>

        <div className="pdf-block">
          <section className="destaque avoid-break">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div className="small muted">ALUGUEL MENSAL DE MERCADO (CENTRAL)</div>
                <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.1 }} className="tabnum">{brl(L.res.valorArredondado)}</div>
                <div className="small">{ok(L.res.valorArredondado) ? `(${extenso(L.res.valorArredondado)}) por mês, sem condomínio e IPTU` : 'Dados de locação insuficientes para conclusão.'}</div>
              </div>
              <div className="small" style={{ textAlign: 'right' }}>
                <div>Campo de arbítrio (±{cfg.arbitrioPct}%): <b className="tabnum">{brl(L.res.inf)} a {brl(L.res.sup)}</b></div>
                <div>Valor unitário: <b className="tabnum">{ok(L.media) ? `R$ ${fmt2(L.media)}/m²/mês` : '—'}</b></div>
                <div>Fundamentação: <b>{L.fund.label}</b> · Precisão: <b>{L.precisao.label}</b></div>
              </div>
            </div>
          </section>
        </div>

        <div className="pdf-block">
          <section>
            <h2>1. METODOLOGIA</h2>
            <p>O valor locativo foi estimado pelo <b>Método Comparativo Direto de Dados de Mercado</b>, com amostra própria de imóveis ofertados ou locados, independente da amostra de venda. Cada dado passou pela mesma quarentena e conferência (fonte, área e tipologia) adotadas na avaliação de venda. O valor unitário bruto é o aluguel mensal dividido pela área privativa (R$/m²/mês), sem condomínio e IPTU. Aplicaram-se os mesmos fatores de homogeneização da avaliação de venda (padrão, {cfg.usarVistaOrient === false ? 'andar' : 'andar/vista/insolação'}, vagas{cfg.fatorArea ? ' e área' : ''}), com fator oferta de locação de {fmt2(num(L.cfg.fOferta))}, por ser a margem de negociação do aluguel em geral menor que a da venda (critério adotado).</p>
            <p><b>Saneamento.</b> Como critério adotado (não exigência literal da norma), foram excluídos iterativamente os valores fora de ±{fmt0(num(cfg.saneamentoPct))}% da média. O campo de arbítrio de ±15% observa a NBR 14.653-2.</p>
          </section>
        </div>

        <Metodologia A={L} area={area} loc cfg={cfg} tipologia={im.tipologia} bairro={im.bairro || 'na região'} />
        {cfg.graficoFipezap !== false && (
          <div className="pdf-block">
            <h3>Evolução dos aluguéis anunciados no Rio de Janeiro</h3>
            <GraficoSerie tipo="locacao" />
          </div>
        )}
        {chunk(L.aprovadas, 18).map((grupo, gi) => (
          <div className="pdf-block" key={gi}>
            {gi === 0 && <h2>2. DADOS DE LOCAÇÃO AUDITADOS E MEMÓRIA DE CÁLCULO</h2>}
            <div className="tbl-wrap">
              <table style={{ minWidth: 600 }}>
                <thead><tr><th>#</th><th style={{ textAlign: 'left' }}>Elemento</th><th>Área m²</th><th>Aluguel R$</th><th>Vg/Pd</th><th>R$/m² bruto</th><th>ΠF</th><th>R$/m² hom.</th><th>Uso</th></tr></thead>
                <tbody>
                  {grupo.map((l) => (
                    <tr key={l.s.id} style={!usadosIds.has(l.s.id) ? { color: '#9a3412' } : undefined}>
                      <td className="n">{idxDe(l.s.id)}</td>
                      <td>{l.s.edificio}<div className="muted" style={{ fontSize: 8.5 }}>{nomeMicro(state.catalogo, l.s.micro) ? nomeMicro(state.catalogo, l.s.micro) + ' · ' : ''}{l.s.tipo} · {l.s.natureza === 'transacao' ? 'locado' : 'oferta'}</div></td>
                      <td className="n">{fmt2(num(l.s.area))}</td>
                      <td className="n">{fmt0(money(l.s.valor))}</td>
                      <td className="n">{v(l.s.vagas)}/{v(l.s.padrao)}</td>
                      <td className="n">{fmt2(l.vb)}</td>
                      <td className="n">{fmt3(l.f.prod)}</td>
                      <td className="n"><b>{fmt2(l.vh)}</b></td>
                      <td style={{ textAlign: 'center' }}>{usadosIds.has(l.s.id) ? 'U' : 'S'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
        {L.aprovadas.length === 0 && <div className="pdf-block"><h2>2. DADOS DE LOCAÇÃO</h2><p>Nenhum dado de locação aprovado.</p></div>}

        <div className="pdf-block">
          <section>
            <h3>Indicadores estatísticos (R$/m²/mês homogeneizado)</h3>
            <table>
              <tbody>
                <tr><th style={{ textAlign: 'left' }}>Média saneada</th><td className="n">{ok(L.media) ? `R$ ${fmt2(L.media)}` : '—'}</td><th style={{ textAlign: 'left' }}>Mediana</th><td className="n">{ok(L.mediana) ? `R$ ${fmt2(L.mediana)}` : '—'}</td></tr>
                <tr><th style={{ textAlign: 'left' }}>Desvio padrão</th><td className="n">{ok(L.dp) ? `R$ ${fmt2(L.dp)}` : '—'}</td><th style={{ textAlign: 'left' }}>Coeficiente de variação</th><td className="n">{pct1(L.cv)} ({semaforoCV(L.cv).txt.toLowerCase()})</td></tr>
                <tr><th style={{ textAlign: 'left' }}>Dados utilizados</th><td className="n">{L.n} de {L.contagem.aprovados} aprovados</td><th style={{ textAlign: 'left' }}>Amplitude IC 80%</th><td className="n">{pct1(L.amplitudeIC)}</td></tr>
              </tbody>
            </table>
            <h3 style={{ marginTop: 8 }}>Fundamentação (NBR 14.653-2, tratamento por fatores): {L.fund.label}, {L.fund.pts} pontos</h3>
            <ul style={{ margin: 0, paddingLeft: 18 }} className="small">{L.fund.itens.map((it) => <li key={it.n}>Item {it.n}, {it.nome.toLowerCase()}: <b>{it.grau ? 'Grau ' + ['', 'I', 'II', 'III'][it.grau] : 'não atendido'}</b>. {it.obs}</li>)}</ul>
            <h3 style={{ marginTop: 8 }}>Fontes</h3>
            <ul style={{ margin: 0, paddingLeft: 18 }} className="small">{L.aprovadas.map((l) => <li key={l.s.id} style={{ wordBreak: 'break-all' }}>{idxDe(l.s.id)} — {v(l.s.fonte)}{l.s.acessoEm ? ` · acesso em ${dataBR(l.s.acessoEm)}` : ''}</li>)}</ul>
            <p className="small muted" style={{ marginTop: 4 }}>Foto e dados de cada anúncio: ver anexo de fichas dos dados de locação.</p>
          </section>
        </div>

        <div className="pdf-block">
          <section>
            <h2>3. RENTABILIDADE E COERÊNCIA COM O VALOR DE VENDA</h2>
            <p>A rentabilidade bruta anual (aluguel × 12 ÷ valor de venda) serve de teste de coerência entre as duas avaliações. A faixa de referência adotada, de {fmt2(R.mn)}% a {fmt2(R.mx)}% a.a., é critério do avaliador para o mercado residencial da região, não um parâmetro normativo, e deve ser calibrada com dados locais.</p>
            {R.linhas.length > 0 ? (
              <table>
                <thead><tr><th style={{ textAlign: 'left' }}>Comparação</th><th>Aluguel/mês</th><th>Venda</th><th>Rentab. a.a.</th><th>Situação</th></tr></thead>
                <tbody>{R.linhas.map((x) => <tr key={x.id}><td>{x.label}</td><td className="n">{brl(x.alug)}</td><td className="n">{brl(x.venda)}</td><td className="n"><b>{pct1(x.r)}</b></td><td>{sitTxt[x.sit]}</td></tr>)}</tbody>
              </table>
            ) : <p>Sem dados suficientes para o cruzamento.</p>}
            {R.impl && <p style={{ marginTop: 6 }}>Valor de venda implícito pelo aluguel avaliado, na faixa de referência: <b className="tabnum">{brl(R.impl.de)} a {brl(R.impl.ate)}</b>.{ok(A.res.valorCentral) ? ` A avaliação de venda chegou a ${brl(A.res.valorCentral)}${A.res.valorCentral < R.impl.de ? ', abaixo dessa faixa: ou a amostra de venda está deprimida, ou o aluguel está acima do mercado' : A.res.valorCentral > R.impl.ate ? ', acima dessa faixa: ou a amostra de venda está inflada, ou o aluguel está abaixo do mercado' : ', dentro dessa faixa: as duas avaliações são coerentes'}.` : ''}</p>}
          </section>
        </div>

        <div className="pdf-block">
          <section>
            <h2>4. CONCLUSÃO</h2>
            <div className="faixa avoid-break tabnum" style={{ margin: '8px 0' }}>
              <div><div className="small muted">Limite inferior (−{cfg.arbitrioPct}%)</div><div style={{ fontSize: 15, fontWeight: 700 }}>{brl(L.res.inf)}</div></div>
              <div className="central"><div className="small" style={{ opacity: 0.8 }}>Aluguel central</div><div style={{ fontSize: 18, fontWeight: 700 }}>{brl(L.res.valorArredondado)}</div></div>
              <div><div className="small muted">Limite superior (+{cfg.arbitrioPct}%)</div><div style={{ fontSize: 15, fontWeight: 700 }}>{brl(L.res.sup)}</div></div>
            </div>
            {ok(L.res.valorArredondado) && <p>Custo mensal total de ocupação estimado para o inquilino: aluguel {brl(L.res.valorArredondado)}{ok(cond) ? ` + condomínio ${brl(cond)}` : ''}{ok(iptu) ? ` + IPTU ${brl(iptu)}` : ''} = <b>{brl(custoTotal)}</b>{ok(money(im.iptuCotaUnica)) ? ` (cota única ${brl(money(im.iptuCotaUnica))}/ano, equivalente a ${brl(money(im.iptuCotaUnica) / 12)}/mês)` : ''}.</p>}
            {sitPret && <p>Aluguel pretendido pelo proprietário: <b>{brl(pret)}</b>, {sitPret === 'dentro' ? 'dentro do campo de arbítrio' : sitPret === 'acima' ? `acima do limite superior em ${pct1((pret / L.res.sup - 1) * 100)}` : `abaixo do limite inferior em ${pct1((1 - pret / L.res.inf) * 100)}`} ({pct1((pret / L.res.valorCentral - 1) * 100)} em relação ao valor central).</p>}
            <h3>Ressalvas</h3>
            <ul style={{ margin: '0 0 6px', paddingLeft: 18 }}>{ress.map((x, i) => <li key={i} style={{ marginBottom: 2 }}>{x}</li>)}</ul>
            {state.conclusao.obsLocacao && <><h3>Observações técnicas</h3><p style={{ whiteSpace: 'pre-wrap' }}>{state.conclusao.obsLocacao}</p></>}
          </section>
        </div>
        <Historico historico={state.historico} />
        <div className="pdf-block">
          <section>
            <p style={{ marginTop: 10 }}>{v(im.cidade)}, {dataBR(im.dataVistoria)}.</p>
            <div className="assin avoid-break">
              <div><b>{v(im.responsavel)}</b><br />Elaborado por (vistoria e análise de mercado)</div>
              {modo === 'laudo'
                ? <div><b>{im.habilitado}</b><br />Responsável técnico — {im.registro}{im.rrt ? <><br />RRT/ART {im.rrt}</> : null}</div>
                : <div><b>Validação — Gerência J. Tavares</b><br />Nome: ______________________<br />Data: ____/____/______</div>}
            </div>
          </section>
        </div>

        {state.fotos.length > 0 && chunk(state.fotos, 2).map((par, ri) => (
          <div className="pdf-block" key={'ph' + ri} data-break={ri === 0 ? 'before' : undefined}>
            {ri === 0 && <><h2>{state.imovel.fotosAutoria ? 'ANEXO I — RELATÓRIO FOTOGRÁFICO' : 'ANEXO I — RELATÓRIO FOTOGRÁFICO VISTORIADO'}</h2>{state.imovel.fotosAutoria && <p className="small">Autoria das fotos: {state.imovel.fotosAutoria}.</p>}</>}
            <div className="foto-grid" style={{ marginBottom: 10 }}>
              {par.map((f, j) => (
                <figure className="foto-card" key={f.id} style={{ margin: 0 }}>
                  <img src={f.data} alt={f.legenda || f.categoria} />
                  <figcaption className="small" style={{ marginTop: 4 }}><b>Foto {String(ri * 2 + j + 1).padStart(2, '0')}</b>{[f.legenda, !f.legenda && f.categoria].filter(Boolean).length ? ' — ' : ''}{f.legenda || f.categoria}{f.legenda && f.categoria ? <span className="muted"> ({f.categoria})</span> : null}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        ))}
        <FichasAmostras titulo={`ANEXO ${state.fotos.length ? 'II' : 'I'} — FICHAS DOS DADOS DE LOCAÇÃO`} linhas={L.aprovadas} idxDe={idxDe} usadosIds={usadosIds} loc catalogo={state.catalogo} />
      </div>
    </div>
  );
});

export default ParecerLocacao;
