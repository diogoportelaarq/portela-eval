import React, { forwardRef } from 'react';
import Historico from './Historico.jsx';
import Metodologia from './Metodologia.jsx';
import GraficoSerie from './GraficoSerie.jsx';
import FichasAmostras, { auditarFontes } from './FichasAmostras.jsx';
import { MODOS, modoEfetivo, PADROES, ORIENTACOES, VISTAS, CHECKLIST, TIPOS_VAGA } from '../lib/constants.js';
import { nomeMicro, acharMicro } from '../lib/catalogo.js';
import { brl, fmt0, fmt2, fmt3, pct1, num, money, ok, dataBR, extenso, semaforoCV } from '../lib/calc.js';

const chunk = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out; };
const lbl = (arr, id) => arr.find((x) => x.id === id)?.label || '—';
const curto = (arr, id) => arr.find((x) => x.id === id)?.curto || '—';
const v = (x, suf = '') => (x !== undefined && x !== null && String(x).trim() !== '' ? `${x}${suf}` : '—');

export function codigoDoc(state) {
  const d = (state.imovel.dataVistoria || '').replace(/-/g, '');
  const base = `${state.imovel.edificio}|${state.imovel.unidade}|${state.imovel.endereco}`;
  let h = 0;
  for (const c of base) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `PE-${d || 'S-DATA'}-${(h % 46656).toString(36).toUpperCase().padStart(3, '0')}`;
}

export function ressalvas(state, A) {
  const r = [];
  if (A.n < 3) r.push(`Amostra com ${A.n} dado(s) efetivamente utilizado(s): insuficiente para qualquer grau de fundamentação da NBR 14.653-2 (mínimo 3).`);
  else if (A.n < 5) r.push(`Amostra com ${A.n} dados utilizados: abaixo de 5, o enquadramento fica limitado ao Grau I.`);
  if (A.contagem.pendentes) r.push(`${A.contagem.pendentes} dado(s) coletado(s) permanecem pendentes de conferência e não foram considerados no cálculo.`);
  if (ok(A.cv) && A.cv > 25) r.push(`Coeficiente de variação de ${pct1(A.cv)} indica amostra heterogênea; recomenda-se ampliar ou refinar a pesquisa.`);
  const ofertas = A.usados.filter((l) => l.s.natureza !== 'transacao').length;
  if (A.n && ofertas === A.n) r.push(`Todos os dados são ofertas, tratadas com fator oferta ${fmt2(num(A.cfg.fOferta))}; não há transações efetivadas na amostra.`);
  if (A.microsUsadas && A.microsUsadas.length > 1) r.push(`A amostra utilizada reúne ${A.microsUsadas.length} microrregiões${A.microsUsadas.includes('') ? ' (incluindo dados sem microrregião informada)' : ''}; diferenças de localização não são corrigidas por fator e podem distorcer o valor unitário.`);
  else if (state.imovel.micro && A.microsUsadas && A.microsUsadas.length === 1 && A.microsUsadas[0] !== state.imovel.micro) r.push('Os dados utilizados não pertencem à microrregião do avaliando.');
  const tip = A.usados.filter((l) => l.s.tipo !== state.imovel.tipologia).length;
  if (tip) r.push(`${tip} dado(s) utilizado(s) com tipologia diferente da do avaliando.`);
  const fora = A.usados.filter((l) => l.f.prod < 0.8 || l.f.prod > 1.25).length;
  if (fora) r.push(`${fora} dado(s) com produto de fatores fora do intervalo 0,80–1,25.`);
  const manuais = A.usados.filter((l) => Object.values(l.f.manual).some(Boolean)).length;
  if (manuais) r.push(`${manuais} dado(s) com fator(es) definido(s) manualmente pelo avaliador.`);
  r.push(`Os coeficientes de homogeneização adotados (padrão, vista, insolação, andar, vagas${state.cfg.fatorArea ? ' e área' : ''}) são parâmetros do avaliador para a região e devem ser fundamentados para sustentar graus mais elevados, conforme a NBR 14.653-2.`);
  return r;
}

const Laudo = forwardRef(function Laudo({ state, analise: A }, ref) {
  const im = state.imovel;
  const P = PADROES.find((p) => p.n === Number(state.padrao));
  const modo = modoEfetivo(im);
  const titulo = modo === 'laudo' ? 'LAUDO TÉCNICO DE AVALIAÇÃO DE MERCADO' : 'ESTUDO DE AVALIAÇÃO MERCADOLÓGICA';
  const cod = codigoDoc(state);
  const cond = money(im.condominio), iptu = money(im.iptu);
  const area = num(im.areaPrivativa);
  const sem = semaforoCV(A.cv);
  const usadosIds = new Set(A.usados.map((l) => l.s.id));
  const idxDe = (id) => String(state.amostras.findIndex((x) => x.id === id) + 1).padStart(2, '0');
  const linhasTab = A.aprovadas;
  const cfg = state.cfg;
  const aud = auditarFontes(state.amostras);

  return (
    <div ref={ref} className="laudo" id="laudo">
      <div className="laudo-sheet">
        {aud.exemplos.length > 0 && <div className="pdf-block"><p style={{ background: '#fee2e2', border: '2px solid #b91c1c', color: '#7f1d1d', padding: '8px 10px', fontWeight: 700 }}>ATENÇÃO: este documento usa {aud.exemplos.length} dado(s) de exemplo do aplicativo, que não são anúncios reais. O resultado não tem validade e o documento não deve ser entregue a ninguém.</p></div>}
        {/* CABEÇALHO */}
        <div className="pdf-block">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', borderBottom: '2px solid #14181f', paddingBottom: 8, marginBottom: 10, gap: 12 }}>
            <div>
              <div style={{ fontFamily: 'IBM Plex Mono, monospace', fontSize: 10.5, letterSpacing: '.12em', color: '#444' }}>PORTELA EVAL · J. TAVARES</div>
              <h1>{titulo}</h1>
              <div className="muted small">ABNT NBR 14.653-1 (Procedimentos Gerais) e NBR 14.653-2 (Imóveis Urbanos) · Método Comparativo Direto de Dados de Mercado</div>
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
              <div className="full"><span className="k">Imóvel avaliando</span>{im.edificio || "Edifício não informado"}{im.bloco ? ` — ${im.bloco}` : ''}{im.unidade ? ` — Unidade ${im.unidade}` : ''}{im.coluna ? ` — Coluna ${im.coluna}` : ''}{im.andar ? ` — ${im.andar}º pavimento` : ''}</div>
              <div className="full"><span className="k">Região / Microrregião</span>{acharMicro(state.catalogo, im.micro) ? `${acharMicro(state.catalogo, im.micro).regiaoNome} — ${nomeMicro(state.catalogo, im.micro)}` : 'Não informada'}</div>
              <div className="full"><span className="k">Endereço</span>{v(im.endereco)} — {v(im.bairro)}, {v(im.cidade)}</div>
              <div><span className="k">Solicitante / Proprietário</span>{v(im.solicitante)}</div>
              <div><span className="k">Finalidade</span>{v(im.finalidade)}</div>
              <div><span className="k">Objetivo</span>Valor de mercado para venda</div>
              <div><span className="k">Data da vistoria / referência</span>{dataBR(im.dataVistoria)}</div>
              <div><span className="k">Inscrição IPTU / Matrícula RGI</span>{v(im.iptuRgi)}</div>
              <div><span className="k">Modo de emissão</span>{MODOS[modo]}</div>
              <div className="full"><span className="k">Elaborado por</span>{v(im.responsavel)}</div>
              {modo === 'laudo' && <div className="full"><span className="k">Responsável técnico habilitado</span>{im.habilitado} — {im.registro}{im.rrt ? ` — RRT/ART ${im.rrt}` : ''}</div>}
            </div>
          </section>
        </div>

        {/* RESUMO */}
        <div className="pdf-block">
          <section className="destaque avoid-break">
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
              <div>
                <div className="small muted">VALOR DE MERCADO ESTIMADO (CENTRAL)</div>
                <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.1 }} className="tabnum">{brl(A.res.valorCentral)}</div>
                <div className="small">{ok(A.res.valorCentral) ? `(${extenso(A.res.valorCentral)})` : 'Dados insuficientes para conclusão.'}</div>
              </div>
              <div className="small" style={{ textAlign: 'right' }}>
                <div>Campo de arbítrio (±{cfg.arbitrioPct}%): <b className="tabnum">{brl(A.res.inf)} a {brl(A.res.sup)}</b></div>
                <div>Valor unitário: <b className="tabnum">{ok(A.media) ? `R$ ${fmt0(A.media)}/m²` : '—'}</b> · Área privativa {fmt2(area)} m²</div>
                <div>Fundamentação: <b>{A.fund.label}</b> · Precisão: <b>{A.precisao.label}</b></div>
              </div>
            </div>
          </section>
        </div>

        {/* 1. OBJETO E METODOLOGIA */}
        <div className="pdf-block">
          <section>
            <h2>1. OBJETO, FINALIDADE E PRESSUPOSTOS METODOLÓGICOS</h2>
            <p>O presente {modo === 'laudo' ? 'laudo' : 'estudo'} tem por objeto a determinação do valor de mercado para venda do imóvel residencial urbano identificado acima, tipologia <b>{im.tipologia}</b>, com área privativa de <b>{fmt2(area)} m²</b>, para fins de <b>{(im.finalidade || '').toLowerCase()}</b>, em conformidade com a <b>ABNT NBR 14.653-1</b> (Avaliação de bens — Procedimentos gerais) e a <b>ABNT NBR 14.653-2</b> (Avaliação de bens — Imóveis urbanos).</p>
            <p>Adotou-se o <b>Método Comparativo Direto de Dados de Mercado</b>, que identifica o valor de mercado do bem por meio de tratamento técnico dos atributos de elementos comparáveis, constituintes da amostra. Os dados foram tratados por <b>fatores de homogeneização</b> aplicados de forma multiplicativa ao valor unitário bruto (R$/m² de área privativa): VU<sub>hom</sub> = VU<sub>bruto</sub> × F<sub>of</sub> × F<sub>pc</sub> × F<sub>av</sub> × F<sub>vg</sub>{cfg.fatorArea ? <> × F<sub>ar</sub></> : null}, em que F<sub>of</sub> é o fator oferta ({fmt2(num(cfg.fOferta))} para ofertas e 1,00 para transações), F<sub>pc</sub> o fator padrão/conservação (escala de 5 níveis), F<sub>av</sub> {cfg.usarVistaOrient === false ? 'o fator andar (vista e insolação não aplicadas por não serem verificáveis nos dados de mercado; ficam registradas apenas para o avaliando)' : 'o fator andar/vista/insolação'} e F<sub>vg</sub> o fator vagas de garagem (limitadas a {num(cfg.vagaTeto) || '—'} vagas){cfg.fatorArea ? <>, e F<sub>ar</sub> o fator área, (A<sub>elemento</sub> ÷ A<sub>avaliando</sub>)<sup>n</sup>, com n = 1/8 para diferenças de até 30% e 1/4 acima (Abunahman), que corrige a queda do R$/m² com o aumento da área</> : null}; os fatores estão em forma de razão entre o coeficiente do avaliando e o do elemento.</p>
          </section>
        </div>
        <div className="pdf-block">
          <section>
            <p><b>Auditoria amostral.</b> Cada dado coletado permaneceu em quarentena até conferência individual de três requisitos: (i) fonte/registro verificado; (ii) área privativa real confirmada, sem somar vagas ou varandas não averbadas; (iii) tipologia compatível e padrão confirmado. Foram aplicados detectores automáticos de anúncios duplicados (mesmo edifício, área ±2 m² e mesmo andar ou valor ±5%), de erro de digitação (valor unitário acima de 1,5× ou abaixo de 0,5× a mediana) e de incompatibilidade tipológica. Somente dados aprovados integram o cálculo.</p>
            <p><b>Localização.</b> Os dados foram identificados por região, microrregião de mercado, condomínio, prédio/bloco e coluna. Escopo adotado no cálculo: <b>{A.escopo === 'micro' ? `somente dados da microrregião ${nomeMicro(state.catalogo, im.micro)}` : A.escopo === 'condominio' ? `somente dados do condomínio ${im.edificio}` : 'toda a amostra aprovada'}</b>{A.contagem.foraEscopo ? ` (${A.contagem.foraEscopo} dado(s) aprovado(s) fora do escopo não integraram o cálculo)` : ''}. As microrregiões são agrupamentos de mercado adotados pelo avaliador, não divisões administrativas oficiais.</p>
            <p><b>Saneamento.</b> Como critério adotado pelo avaliador, de prática corrente de mercado (não constitui exigência literal da NBR 14.653-2), foram excluídos iterativamente os valores homogeneizados situados fora do intervalo de ±{fmt0(num(cfg.saneamentoPct))}% em torno da média, até a estabilização do conjunto. O campo de arbítrio de ±15% em torno da estimativa central observa a NBR 14.653-2.</p>
            <h3>Pressupostos e ressalvas</h3>
            <ul style={{ margin: '0 0 6px', paddingLeft: 18 }}>
              {String(state.conclusao.pressupostos || '').split('\n').filter((x) => x.trim()).map((x, i) => <li key={i} style={{ marginBottom: 2 }}>{x}</li>)}
            </ul>
          </section>
        </div>

        <Metodologia A={A} area={area} loc={false} cfg={cfg} tipologia={im.tipologia} bairro={im.bairro || 'na região'} />

        {/* 2. DIAGNÓSTICO DA VISTORIA */}
        <div className="pdf-block">
          <section>
            <h2>2. DIAGNÓSTICO DA VISTORIA ARQUITETÔNICA E BIOCLIMÁTICA</h2>
            <div className="kv">
              <div><span className="k">Tipologia</span>{im.tipologia}</div>
              <div><span className="k">Área privativa / total</span>{fmt2(area)} m² / {ok(num(im.areaTotal)) ? `${fmt2(num(im.areaTotal))} m²` : '—'}</div>
              <div><span className="k">Idade aparente</span>{v(im.idade, num(im.idade) === 1 ? ' ano' : ' anos')}</div>
              <div><span className="k">Dormitórios</span>{v(im.quartos)} quarto(s), {v(im.suites)} suíte(s)</div>
              <div><span className="k">Banheiros</span>{v(im.banheiros)}</div>
              <div><span className="k">Dependência completa</span>{im.dependencia === 'sim' ? 'Sim' : 'Não'}</div>
              <div><span className="k">Vagas de garagem</span>{v(im.vagas)} ({TIPOS_VAGA.includes(im.tipoVaga) ? im.tipoVaga.toLowerCase() : '—'})</div>
              <div><span className="k">Pavimento</span>{v(im.andar, 'º')}</div>
              <div className="full"><span className="k">Padrão construtivo e estado de conservação</span>{P ? <><b>Nível {P.n}/5 — {P.nome}</b> ({P.sub}). {P.desc}</> : 'Não classificado'}</div>
              <div><span className="k">Orientação solar predominante</span>{lbl(ORIENTACOES, im.orientacao)}</div>
              <div><span className="k">Vista predominante</span>{lbl(VISTAS, im.vista)}</div>
            </div>
            <h3>Checklist técnico de infraestrutura / retrofit</h3>
            <table>
              <tbody>
                {CHECKLIST.map((c) => (
                  <tr key={c.id}><td>{c.label}</td><td style={{ width: 90, textAlign: 'center', fontWeight: 600 }}>{im.checklist?.[c.id] ? '✔ Atende' : 'Não verificado'}</td></tr>
                ))}
              </tbody>
            </table>
            <h3>Custos fixos mensais</h3>
            <p className="tabnum">Condomínio: <b>{brl(cond)}</b> · IPTU: <b>{brl(iptu)}</b>{ok(money(im.iptuCotaUnica)) ? ` (cota única ${brl(money(im.iptuCotaUnica))}/ano, equivalente a ${brl(money(im.iptuCotaUnica) / 12)}/mês)` : ''} · Total: <b>{ok(cond) || ok(iptu) ? brl((ok(cond) ? cond : 0) + (ok(iptu) ? iptu : 0)) : '—'}/mês</b>{ok(cond) && ok(area) && area > 0 ? ` (${brl2m((cond + (ok(iptu) ? iptu : 0)) / area)}/m² de área privativa)` : ''}.</p>
            {im.obsVistoria && <><h3>Observações da vistoria</h3><p style={{ whiteSpace: 'pre-wrap' }}>{im.obsVistoria}</p></>}
          </section>
        </div>

        {/* 3. DIAGNÓSTICO DE MERCADO */}
        <div className="pdf-block">
          <section>
            <h2>3. DIAGNÓSTICO DE MERCADO</h2>
            <p>Mercado com desempenho considerado <b>{(state.mercado.desempenho || '').toLowerCase()}</b> e liquidez <b>{(state.mercado.liquidez || '').toLowerCase()}</b> para o imóvel avaliando, considerando sua tipologia, padrão, posição e a oferta concorrente identificada na pesquisa ({A.contagem.coletados} dado(s) coletado(s) em {v(im.bairro)}).</p>
            {state.mercado.obs && <p style={{ whiteSpace: 'pre-wrap' }}>{state.mercado.obs}</p>}
          </section>
        </div>
        {cfg.graficoFipezap !== false && (
          <div className="pdf-block">
            <h3>Evolução dos preços anunciados no Rio de Janeiro</h3>
            <GraficoSerie tipo="venda" />
          </div>
        )}

        {/* 4. PLANILHA DE DADOS */}
        {chunk(linhasTab, 18).length === 0 ? (
          <div className="pdf-block"><section><h2>4. PLANILHA DE DADOS DE MERCADO AUDITADOS E MEMÓRIA DE CÁLCULO</h2><p>Nenhum dado aprovado na amostra.</p></section></div>
        ) : chunk(linhasTab, 18).map((grupo, gi) => (
          <div className="pdf-block" key={gi}>
            {gi === 0 && <h2>4. PLANILHA DE DADOS DE MERCADO AUDITADOS E MEMÓRIA DE CÁLCULO</h2>}
            <div className="tbl-wrap">
              <table style={{ minWidth: 640 }}>
                <thead>
                  <tr><th>#</th><th style={{ textAlign: 'left' }}>Elemento</th><th>Área m²</th><th>Valor R$</th><th>And./Vg/Pd</th><th>R$/m² bruto</th><th>F<sub>of</sub></th><th>F<sub>pc</sub></th><th>F<sub>av</sub></th><th>F<sub>vg</sub></th>{cfg.fatorArea && <th>F<sub>ar</sub></th>}<th>ΠF</th><th>R$/m² hom.</th><th>Uso</th></tr>
                </thead>
                <tbody>
                  {grupo.map((l) => (
                    <tr key={l.s.id} style={!usadosIds.has(l.s.id) ? { color: '#9a3412' } : undefined}>
                      <td className="n">{idxDe(l.s.id)}</td>
                      <td>{l.s.edificio}<div className="muted" style={{ fontSize: 8.5 }}>{nomeMicro(state.catalogo, l.s.micro) ? nomeMicro(state.catalogo, l.s.micro) + ' · ' : ''}{l.s.coluna ? `col. ${l.s.coluna} · ` : ''}{l.s.tipo} · {l.s.natureza === 'transacao' ? 'transação' : 'oferta'} · {curto(VISTAS, l.s.vista)} · {curto(ORIENTACOES, l.s.orientacao)}</div></td>
                      <td className="n">{fmt2(num(l.s.area))}</td>
                      <td className="n">{fmt0(money(l.s.valor))}</td>
                      <td className="n">{v(l.s.andar)}/{v(l.s.vagas)}/{v(l.s.padrao)}</td>
                      <td className="n">{fmt0(l.vb)}</td>
                      <td className="n">{fmt3(l.f.of)}</td>
                      <td className="n">{fmt3(l.f.pc)}</td>
                      <td className="n">{fmt3(l.f.av)}</td>
                      <td className="n">{fmt3(l.f.vg)}</td>
                      {cfg.fatorArea && <td className="n">{fmt3(l.f.ar)}</td>}
                      <td className="n">{fmt3(l.f.prod)}</td>
                      <td className="n"><b>{fmt0(l.vh)}</b></td>
                      <td style={{ textAlign: 'center' }}>{usadosIds.has(l.s.id) ? 'U' : 'S'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
        <div className="pdf-block">
          <p className="small muted" style={{ marginTop: 4 }}>Legenda: And./Vg/Pd = andar / vagas / padrão (1–5); ΠF = produto dos fatores; U = utilizado; S = saneado (excluído pelo critério de ±{fmt0(num(cfg.saneamentoPct))}%). Avaliando: andar {v(im.andar)}, {v(im.vagas)} vaga(s), padrão {v(state.padrao)}, vista {curto(VISTAS, im.vista)}, orientação {curto(ORIENTACOES, im.orientacao)}. Coeficientes: padrão {[1, 2, 3, 4, 5].map((n) => fmt2(num(cfg.coefPadrao[n]))).join(' / ')}; vista {VISTAS.map((x) => `${x.curto} ${fmt2(num(cfg.coefVista[x.id]))}`).join(', ')}; insolação {ORIENTACOES.map((x) => `${x.curto} ${fmt2(num(cfg.coefOrient[x.id]))}`).join(', ')}; andar {fmt2(num(cfg.andarPct))}% por pavimento (teto {v(cfg.andarTeto)}º); vagas {fmt2(num(cfg.vagaPct))}% por vaga (limitadas a {v(cfg.vagaTeto)}){cfg.fatorArea ? '; fator área Far = (A elemento ÷ A avaliando)^n, n = 1/8 até 30% de diferença e 1/4 acima (Abunahman)' : ''}.</p>
          <p className="small muted">Coletados: {A.contagem.coletados} · Aprovados: {A.contagem.aprovados} · Pendentes (fora do cálculo): {A.contagem.pendentes} · Descartados na conferência: {A.contagem.descartados} · Saneados: {A.contagem.outliers} · Efetivamente utilizados: {A.n}.</p>
        </div>
        <div className="pdf-block">
          <h3>Indicadores estatísticos (dados utilizados, R$/m² homogeneizado)</h3>
          <table className="avoid-break">
            <tbody>
              <tr><th style={{ textAlign: 'left' }}>Média saneada</th><td className="n">{ok(A.media) ? `R$ ${fmt2(A.media)}` : '—'}</td><th style={{ textAlign: 'left' }}>Mediana</th><td className="n">{ok(A.mediana) ? `R$ ${fmt2(A.mediana)}` : '—'}</td></tr>
              <tr><th style={{ textAlign: 'left' }}>Desvio padrão</th><td className="n">{ok(A.dp) ? `R$ ${fmt2(A.dp)}` : '—'}</td><th style={{ textAlign: 'left' }}>Coeficiente de variação</th><td className="n">{pct1(A.cv)} ({sem.txt.toLowerCase()})</td></tr>
              <tr><th style={{ textAlign: 'left' }}>Média antes da homogeneização</th><td className="n">{ok(A.estatBruta.media) ? `R$ ${fmt2(A.estatBruta.media)}` : '—'}</td><th style={{ textAlign: 'left' }}>CV antes da homogeneização</th><td className="n">{pct1(A.estatBruta.cv)}</td></tr>
              <tr><th style={{ textAlign: 'left' }}>IC 80% da média (t = {fmt3(A.t)})</th><td className="n">{ok(A.icSemi) ? `${fmt0(A.media - A.icSemi)} a ${fmt0(A.media + A.icSemi)}` : '—'}</td><th style={{ textAlign: 'left' }}>Amplitude do IC 80%</th><td className="n">{pct1(A.amplitudeIC)}</td></tr>
            </tbody>
          </table>
          <p className="small muted" style={{ marginTop: 4 }}>Faixas de CV (critério de leitura adotado, não normativo): até 15% homogênea; 15–25% moderada; acima de 25% elevada.</p>
        </div>
        {linhasTab.length > 0 && (
          <div className="pdf-block">
            <h3>Fontes dos dados utilizados</h3>
            <table><tbody>{linhasTab.map((l) => <tr key={l.s.id}><td style={{ width: 28 }} className="n">{idxDe(l.s.id)}</td><td style={{ wordBreak: 'break-all' }}>{l.s.fonte || '—'}{l.s.acessoEm ? ` · acesso em ${dataBR(l.s.acessoEm)}` : ''}</td></tr>)}</tbody></table>
            <p className="small muted" style={{ marginTop: 4 }}>Foto e dados de cada anúncio: ver Anexo II — Fichas dos dados de mercado.</p>
          </div>
        )}

        {/* 5. ESPECIFICAÇÃO */}
        <div className="pdf-block">
          <section style={{ marginTop: 10 }}>
            <h2>5. ESPECIFICAÇÃO DA AVALIAÇÃO (NBR 14.653-2)</h2>
            <table>
              <thead><tr><th style={{ textAlign: 'left' }}>Item — tratamento por fatores</th><th>Grau III</th><th>Grau II</th><th>Grau I</th><th>Atingido</th></tr></thead>
              <tbody>
                {A.fund.itens.map((it) => (
                  <tr key={it.n}><td>{it.n}. {it.nome}<div className="muted" style={{ fontSize: 8.5 }}>{it.obs}</div></td><td>{it.crit[3]}</td><td>{it.crit[2]}</td><td>{it.crit[1]}</td><td style={{ textAlign: 'center', fontWeight: 700 }}>{it.grau ? ['', 'I', 'II', 'III'][it.grau] : '—'}</td></tr>
                ))}
              </tbody>
            </table>
            <p style={{ marginTop: 6 }}>Pontuação: <b>{A.fund.pts}</b> pontos. Enquadramento quanto à fundamentação: <b>{A.fund.label}</b>. Grau de precisão (amplitude do intervalo de confiança de 80% em torno da estimativa central: III ≤ 30%, II ≤ 40%, I ≤ 50%): <b>{A.precisao.label}</b>{ok(A.amplitudeIC) ? ` (${pct1(A.amplitudeIC)})` : ''}.</p>
          </section>
        </div>

        {/* 6. CONCLUSÃO */}
        <div className="pdf-block">
          <section>
            <h2>6. CONCLUSÃO TÉCNICA E FAIXA DE VALORES</h2>
            <p>Com base na vistoria, na pesquisa de mercado auditada e no tratamento estatístico acima, conclui-se pelo valor unitário médio homogeneizado de <b className="tabnum">{ok(A.media) ? `R$ ${fmt2(A.media)}/m²` : '—'}</b> que, aplicado à área privativa de {fmt2(area)} m², resulta no valor de mercado central de:</p>
            <div className="faixa avoid-break tabnum" style={{ margin: '8px 0' }}>
              <div><div className="small muted">Limite inferior (−{cfg.arbitrioPct}%)</div><div style={{ fontSize: 15, fontWeight: 700 }}>{brl(A.res.inf)}</div></div>
              <div className="central"><div className="small" style={{ opacity: 0.8 }}>Valor central</div><div style={{ fontSize: 18, fontWeight: 700 }}>{brl(A.res.valorCentral)}</div></div>
              <div><div className="small muted">Limite superior (+{cfg.arbitrioPct}%)</div><div style={{ fontSize: 15, fontWeight: 700 }}>{brl(A.res.sup)}</div></div>
            </div>
            {ok(A.res.valorCentral) && <p><b>Valor central: {brl(A.res.valorCentral)} ({extenso(A.res.valorCentral)})</b>. Valor central arredondado: {brl(A.res.valorArredondado)}. O campo de arbítrio corresponde à semi-amplitude de 15% em torno da estimativa central, conforme a NBR 14.653-2, dentro do qual o avaliador pode fixar o valor final justificadamente.</p>}
          </section>
        </div>
        <div className="pdf-block">
          <section>
            <h3>Ressalvas metodológicas</h3>
            <ul style={{ margin: '0 0 6px', paddingLeft: 18 }}>{ressalvas(state, A).map((x, i) => <li key={i} style={{ marginBottom: 2 }}>{x}</li>)}</ul>
            {state.conclusao.observacoes && <><h3>Observações técnicas</h3><p style={{ whiteSpace: 'pre-wrap' }}>{state.conclusao.observacoes}</p></>}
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

        {/* ANEXO I — FOTOS */}
        {state.fotos.length > 0 && chunk(state.fotos, 2).map((par, ri) => (
          <div className="pdf-block" key={'ph' + ri} data-break={ri === 0 ? 'before' : undefined}>
            {ri === 0 && <><h2>{state.imovel.fotosAutoria ? 'ANEXO I — RELATÓRIO FOTOGRÁFICO' : 'ANEXO I — RELATÓRIO FOTOGRÁFICO VISTORIADO'}</h2>{state.imovel.fotosAutoria && <p className="small">Autoria das fotos: {state.imovel.fotosAutoria}.</p>}</>}
            <div className="foto-grid" style={{ marginBottom: 10 }}>
              {par.map((f, j) => {
                const n = ri * 2 + j + 1;
                return (
                  <figure className="foto-card" key={f.id} style={{ margin: 0 }}>
                    <img src={f.data} alt={f.legenda || f.categoria} />
                    <figcaption className="small" style={{ marginTop: 4 }}><b>Foto {String(n).padStart(2, '0')}</b>{[f.legenda, !f.legenda && f.categoria].filter(Boolean).length ? ' — ' : ''}{f.legenda || f.categoria}{f.legenda && f.categoria ? <span className="muted"> ({f.categoria})</span> : null}</figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        ))}
        <FichasAmostras titulo={`ANEXO ${state.fotos.length ? 'II' : 'I'} — FICHAS DOS DADOS DE MERCADO`} linhas={linhasTab} idxDe={idxDe} usadosIds={usadosIds} loc={false} catalogo={state.catalogo} />
      </div>
    </div>
  );
});

function brl2m(x) {
  return ok(x) ? 'R$ ' + x.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—';
}

export default Laudo;
