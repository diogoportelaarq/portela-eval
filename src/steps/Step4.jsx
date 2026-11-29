import React, { useMemo, useState } from 'react';
import { Plus, ClipboardPaste, Eraser, ShieldCheck, Pencil, Ban, RotateCcw, AlertTriangle, Copy, Ruler, Shuffle, Activity, Sigma, Award, SlidersHorizontal, TrendingUp, CheckCircle2, XCircle, ChevronDown } from 'lucide-react';
import { Card, Button, Badge, Modal, Field, Input, Select, Segmented, Toggle, Stat, TextArea, cx } from '../components/ui.jsx';
import { TIPOLOGIAS, VISTAS, ORIENTACOES, PADROES, DESEMPENHO, LIQUIDEZ } from '../lib/constants.js';
import { brl, fmt0, fmt2, fmt3, pct1, num, money, ok, parseBR, semaforoCV, vuBruto, fatores, calcRentab } from '../lib/calc.js';
import { novaAmostra } from '../lib/exemplos.js';
import { comprimirImagem } from '../lib/image.js';
import { nomeMicro, norm, microPorNome } from '../lib/catalogo.js';
import { SeletorLocal } from '../components/Localizacao.jsx';
import { MapPinned, Target, Coins } from 'lucide-react';

const statusBadge = (s, outlier) => {
  if (s.status === 'pendente') return <Badge cor="amarelo">PENDENTE DE CONFERÊNCIA</Badge>;
  if (s.status === 'descartado') return <Badge cor="cinza">DESCARTADO</Badge>;
  if (outlier) return <Badge cor="laranja">APROVADO · FORA DO SANEAMENTO</Badge>;
  return <Badge cor="verde">APROVADO NA AMOSTRA</Badge>;
};
const alertIcon = { duplicado: Copy, digitacao: Ruler, tipologia: Shuffle, dados: AlertTriangle, regiao: MapPinned };
const semCor = { verde: 'bg-emerald-500', amarelo: 'bg-amber-400', vermelho: 'bg-red-600', cinza: 'bg-slate-300' };

function Step4Inner({ state, set, analise, avisar, setConfirmar }) {
  const [filtro, setFiltro] = useState('todos');
  const [editar, setEditar] = useState(null); // amostra em edição (cópia)
  const [conferir, setConferir] = useState(null); // id
  const [importar, setImportar] = useState(false);
  const [params, setParams] = useState(false);
  const A = analise;
  const outIds = useMemo(() => new Set(A.outliers.map((l) => l.s.id)), [A]);
  const foraIds = useMemo(() => new Set(A.foraEscopo.map((l) => l.s.id)), [A]);
  const cat = state.catalogo;
  const setEscopo = (v) => set((s) => ({ ...s, cfg: { ...s.cfg, escopo: v } }));
  const usadosIds = useMemo(() => new Set(A.usados.map((l) => l.s.id)), [A]);
  const temExemplos = state.amostras.some((s) => s.exemplo);

  const linhasFiltradas = A.linhas.filter((l) => {
    if (filtro === 'pendentes') return l.s.status === 'pendente';
    if (filtro === 'aprovados') return l.s.status === 'aprovado';
    if (filtro === 'micro') return !!state.imovel.micro && l.s.micro === state.imovel.micro;
    if (filtro === 'alertas') return l.s.status !== 'descartado' && (l.alertas.length > 0 || outIds.has(l.s.id));
    return true;
  });
  const nAlert = A.linhas.filter((l) => l.s.status !== 'descartado' && (l.alertas.length > 0 || outIds.has(l.s.id))).length;

  const updAmostra = (id, fn) => set((s) => ({ ...s, amostras: s.amostras.map((a) => (a.id === id ? fn(a) : a)) }));
  const salvarEdicao = (a) => {
    set((s) => {
      const existe = s.amostras.find((x) => x.id === a.id);
      if (!existe) return { ...s, amostras: [...s.amostras, { ...a, status: 'pendente', checks: { fonte: false, area: false, tipologia: false } }] };
      const criticos = ['edificio', 'tipo', 'area', 'valor', 'padrao', 'fonte'];
      const mudou = criticos.some((k) => String(existe[k] ?? '') !== String(a[k] ?? ''));
      const volta = mudou && existe.status === 'aprovado';
      return { ...s, amostras: s.amostras.map((x) => (x.id === a.id ? { ...a, ...(volta ? { status: 'pendente', checks: { fonte: false, area: false, tipologia: false } } : {}) } : x)) };
    });
    setEditar(null);
    avisar(state.amostras.find((x) => x.id === a.id) ? 'Elemento atualizado. Dados críticos alterados voltam para conferência.' : 'Elemento inserido em quarentena (pendente de conferência).');
  };

  const conf = conferir ? A.linhas.find((l) => l.s.id === conferir) : null;
  const sem = semaforoCV(A.cv);
  const im = state.imovel;
  const areaAval = num(im.areaPrivativa);
  const fu = A.loc ? fmt2 : fmt0;

  return (
    <div className="flex flex-col gap-3">
      {/* Painel de saúde da amostra */}
      <Card title="Saúde da amostra" icon={Activity} sub="Calculado apenas sobre dados conferidos e aprovados">
        <div className="grid grid-cols-4 gap-1.5 text-center">
          {[['Coletados', A.contagem.coletados, ''], ['Pendentes', A.contagem.pendentes, 'text-amber-600'], ['Aprovados', A.contagem.aprovados, 'text-emerald-700'], ['Descart./Outl.', A.contagem.descartados + A.contagem.outliers, 'text-slate-500']].map(([l, v, c]) => (
            <div key={l} className="rounded-lg border border-line py-2">
              <div className={cx('text-xl font-semibold tabnum', c)}>{v}</div>
              <div className="text-[10.5px] text-slate-500 leading-tight">{l}</div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
          <Stat label={A.loc ? 'Média saneada (R$/m²/mês)' : 'Média saneada (R$/m²)'} value={ok(A.media) ? fu(A.media) : '—'} sub={`${A.n} dado(s) utilizados`} tone="dark" />
          <Stat label={A.loc ? 'Mediana (R$/m²/mês)' : 'Mediana (R$/m²)'} value={ok(A.mediana) ? fu(A.mediana) : '—'} />
          <Stat label="Desvio padrão" value={ok(A.dp) ? fu(A.dp) : '—'} />
          <div className="rounded-lg border border-line px-3 py-2.5 bg-white">
            <div className="text-[11.5px] text-slate-500">Coef. de variação</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={cx('w-3 h-3 rounded-full', semCor[sem.cor])} />
              <span className="text-[18px] font-semibold tabnum">{pct1(A.cv)}</span>
            </div>
            <div className="text-[11.5px] text-slate-500">{sem.txt}</div>
          </div>
        </div>
        <div className="mt-3 rounded-lg bg-slate-50 border border-line p-3">
          {ok(A.res.valorCentral) ? (
            <>
              <div className="text-[12px] text-slate-500">{A.loc ? 'Aluguel mensal central estimado' : 'Valor central estimado'} ({fmt2(areaAval)} m² × {fu(A.media)} {A.loc ? 'R$/m²/mês' : 'R$/m²'})</div>
              <div className="text-[26px] font-semibold tabnum leading-tight">{brl(A.res.valorCentral)}</div>
              <div className="grid grid-cols-2 gap-2 mt-2 text-[13px] tabnum">
                <div><span className="text-slate-500 block text-[11.5px]">Limite inferior (−15%)</span>{brl(A.res.inf)}</div>
                <div className="text-right"><span className="text-slate-500 block text-[11.5px]">Limite superior (+15%)</span>{brl(A.res.sup)}</div>
              </div>
              <ArbitrioBar A={A} />
            </>
          ) : (
            <p className="text-[13.5px] text-slate-600">{!ok(areaAval) ? 'Informe a área privativa do avaliando na Etapa 1 para calcular o valor total.' : 'Aprove ao menos 2 dados para calcular a média saneada.'}</p>
          )}
          <div className="flex flex-wrap gap-2 mt-3">
            <Badge cor={A.fund.grau >= 2 ? 'verde' : A.fund.grau === 1 ? 'amarelo' : 'vermelho'}>Fundamentação: {A.fund.label} ({A.fund.pts} pts)</Badge>
            <Badge cor={A.precisao.grau >= 2 ? 'verde' : A.precisao.grau === 1 ? 'amarelo' : 'cinza'}>Precisão: {A.precisao.label}{ok(A.amplitudeIC) ? ` (IC80% ${pct1(A.amplitudeIC)})` : ''}</Badge>
          </div>
        </div>
      </Card>

      {/* Lista de amostras */}
      <Card title="Dados de mercado" icon={ShieldCheck} sub="Todo dado entra em quarentena e só vai ao cálculo após conferência">
        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary" icon={Plus} onClick={() => setEditar(novaAmostra({ bairro: im.bairro, tipo: im.tipologia, micro: im.micro, regiao: im.regiao, negocio: A.loc ? 'locacao' : 'venda' }))}>Novo dado</Button>
          <Button icon={ClipboardPaste} onClick={() => setImportar(true)}>Importar em lote</Button>
        </div>
        {temExemplos && (
          <Button small variant="danger" icon={Eraser} className="mt-2 w-full" onClick={() => setConfirmar({ titulo: 'Limpar exemplos', texto: 'Remove os 5 dados de demonstração. Os dados que você inseriu permanecem.', rotulo: 'Limpar exemplos', variant: 'danger', acao: () => { set((s) => ({ ...s, amostras: s.amostras.filter((a) => !a.exemplo) })); setConfirmar(null); avisar('Exemplos removidos.'); } })}>Limpar Exemplos</Button>
        )}
        <div className="flex gap-1.5 overflow-x-auto -mx-4 px-4 mt-3 pb-1">
          {[['todos', `Todos (${A.contagem.coletados})`], ['pendentes', `Pendentes (${A.contagem.pendentes})`], ['aprovados', `Aprovados (${A.contagem.aprovados})`], ['alertas', `Com Alertas / Outliers (${nAlert})`], ...(state.imovel.micro ? [['micro', `Mesma microrregião (${state.amostras.filter((a) => a.micro === state.imovel.micro).length})`]] : [])].map(([id, l]) => (
            <button key={id} type="button" onClick={() => setFiltro(id)} className={cx('shrink-0 h-9 px-3 rounded-full border text-[13px] whitespace-nowrap', filtro === id ? 'bg-ink text-white border-ink' : 'bg-white border-line text-slate-700')}>{l}</button>
          ))}
        </div>

        <div className="mt-3 rounded-lg border border-line bg-slate-50 p-2.5">
          <div className="flex items-center gap-1.5 text-[12.5px] font-medium text-slate-600 mb-1.5"><Target className="w-4 h-4" />Escopo do cálculo</div>
          <Segmented small value={A.escopo} onChange={setEscopo} options={[{ id: 'todos', label: 'Toda a amostra aprovada' }, { id: 'micro', label: `Só ${nomeMicro(cat, state.imovel.micro) || 'a microrregião do avaliando'}` }, { id: 'condominio', label: `Só o condomínio ${state.imovel.edificio || 'do avaliando'}` }]} />
          {A.escopo !== 'todos' && <p className="text-[12px] text-slate-600 mt-1.5">{A.contagem.foraEscopo} aprovado(s) fora do escopo — ficam na lista, mas não entram na média.</p>}
          {A.escopo === 'todos' && A.microsUsadas.length > 1 && <p className="text-[12px] text-amber-800 mt-1.5">A média mistura {A.microsUsadas.length} microrregiões. Na validação com anúncios reais, a orla saiu ~60% mais cara que o interior: prefira restringir o escopo.</p>}
        </div>

        <div className="flex flex-col gap-2 mt-3">
          {linhasFiltradas.length === 0 && <p className="text-center text-[13.5px] text-slate-500 py-6">Nenhum dado neste filtro.</p>}
          {linhasFiltradas.map((l) => {
            const s = l.s;
            const idx = state.amostras.findIndex((x) => x.id === s.id) + 1;
            const outlier = outIds.has(s.id);
            return (
              <div key={s.id} className={cx('rounded-xl border p-3', s.status === 'descartado' ? 'bg-slate-50 border-line opacity-70' : l.alertas.some((a) => a.sev === 'alta') ? 'border-red-300 bg-red-50/40' : 'border-line bg-white')}>
                <div className="flex items-start gap-2">
                  <span className="font-mono text-[12px] text-slate-500 mt-0.5">#{String(idx).padStart(2, '0')}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-[14.5px] leading-snug">{s.edificio || 'Sem identificação'}</div>
                    {(s.micro || s.bloco || s.coluna) && <div className="text-[12px] text-acc">{[nomeMicro(cat, s.micro), s.bloco, s.coluna && `col. ${s.coluna}`].filter(Boolean).join(' · ')}</div>}
                    <div className="text-[12.5px] text-slate-500">{s.tipo} · {fmt2(num(s.area))} m² · {s.andar ? `${s.andar}º and.` : 'andar —'} · {s.vagas || 0} vaga(s) · padrão {s.padrao || '—'}{s.natureza === 'transacao' ? ' · transação' : ' · oferta'}</div>
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap gap-1">{statusBadge(s, outlier)}{foraIds.has(s.id) && <Badge cor="cinza">FORA DO ESCOPO</Badge>}{norm(s.edificio) && norm(s.edificio) === norm(state.imovel.edificio) && <Badge cor="azul">{s.coluna && s.coluna === state.imovel.coluna ? 'MESMO CONDOMÍNIO E COLUNA' : 'MESMO CONDOMÍNIO'}</Badge>}{s.exemplo && <Badge cor="azul">EXEMPLO</Badge>}</div>
                <div className="grid grid-cols-3 gap-2 mt-2 text-[12.5px] tabnum">
                  <div><span className="block text-[11px] text-slate-500">{A.loc ? 'Aluguel/mês' : 'Valor'}</span>{brl(money(s.valor))}</div>
                  <div><span className="block text-[11px] text-slate-500">R$/m² bruto</span>{fu(l.vb)}</div>
                  <div><span className="block text-[11px] text-slate-500">R$/m² homog.</span><b>{fu(l.vh)}</b></div>
                </div>
                {s.status !== 'descartado' && (l.alertas.length > 0 || outlier) && (
                  <ul className="mt-2 flex flex-col gap-1">
                    {l.alertas.map((a, i) => {
                      const Ic = alertIcon[a.tipo] || AlertTriangle;
                      return <li key={i} className={cx('flex gap-1.5 text-[12.5px] leading-snug', a.sev === 'alta' ? 'text-red-700' : a.sev === 'baixa' ? 'text-slate-500' : 'text-amber-800')}><Ic className="w-4 h-4 shrink-0 mt-px" />{a.msg}{a.par ? ` (par: #${String(state.amostras.findIndex((x) => x.id === a.par) + 1).padStart(2, '0')})` : ''}</li>;
                    })}
                    {outlier && <li className="flex gap-1.5 text-[12.5px] text-orange-800"><AlertTriangle className="w-4 h-4 shrink-0 mt-px" />Fora do intervalo de ±{state.cfg.saneamentoPct}% da média saneada — excluído do cálculo (outlier).</li>}
                  </ul>
                )}
                <div className="flex flex-wrap gap-2 mt-2.5">
                  {s.status === 'pendente' && <Button small variant="warn" icon={ShieldCheck} onClick={() => setConferir(s.id)}>Conferir e Aprovar Dado</Button>}
                  {s.status === 'aprovado' && <Button small icon={ShieldCheck} onClick={() => setConferir(s.id)}>Ver conferência</Button>}
                  <Button small icon={Pencil} onClick={() => setEditar({ ...s, overrides: { ...(s.overrides || {}) } })}>Editar</Button>
                  {s.status !== 'descartado'
                    ? <Button small variant="danger" icon={Ban} onClick={() => updAmostra(s.id, (a) => ({ ...a, status: 'descartado' }))}>Descartar</Button>
                    : <Button small icon={RotateCcw} onClick={() => updAmostra(s.id, (a) => ({ ...a, status: 'pendente', checks: { fonte: false, area: false, tipologia: false } }))}>Reabrir</Button>}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Por microrregião */}
      {Object.keys(A.porMicro).length > 0 && (
        <Card title="R$/m² homogeneizado por microrregião" icon={MapPinned} sub="Dados aprovados (antes do saneamento e do escopo)">
          <div className="flex flex-col gap-1.5">
            {Object.entries(A.porMicro).sort((a, b) => b[1].media - a[1].media).map(([k, g]) => {
              const max = Math.max(...Object.values(A.porMicro).map((x) => x.media));
              const doAval = k && k === state.imovel.micro;
              return (
                <div key={k || 'sem'} className="flex items-center gap-2 text-[12.5px]">
                  <span className={cx('w-40 sm:w-56 truncate', doAval && 'font-semibold')}>{nomeMicro(cat, k) || 'Sem microrregião'}{doAval ? ' ★' : ''}</span>
                  <div className="flex-1 h-4 bg-slate-100 rounded overflow-hidden"><div className={cx('h-full', doAval ? 'bg-acc' : 'bg-slate-400')} style={{ width: `${(g.media / max) * 100}%` }} /></div>
                  <span className="w-16 text-right tabnum">{fmt0(g.media)}</span>
                  <span className="w-8 text-right tabnum text-slate-500">n={g.n}</span>
                </div>
              );
            })}
          </div>
          <p className="text-[11.5px] text-slate-500 mt-2">★ microrregião do avaliando.</p>
        </Card>
      )}

      {/* Saneamento */}
      <Card title={`Saneamento (±${state.cfg.saneamentoPct}% da média) e maiores desvios`} icon={Sigma} sub="Critério adotado de prática de mercado (não é exigência literal da NBR 14.653-2)">
        {A.historico.length > 0 ? (
          <div className="text-[12.5px] text-slate-600 mb-3 tabnum">
            {A.historico.map((h) => <div key={h.iter}>Iteração {h.iter}: n = {h.n}, média = {fmt0(h.media)} R$/m², removidos = {h.removidos}</div>)}
          </div>
        ) : <p className="text-[13px] text-slate-500 mb-3">Aprove ao menos 2 dados.</p>}
        <div className="text-[12.5px] font-medium text-slate-600 mb-1.5">Top maiores desvios (homogeneizado × média saneada)</div>
        <div className="flex flex-col gap-1">
          {A.desvios.slice(0, 5).map((d) => {
            const idx = state.amostras.findIndex((x) => x.id === d.s.id) + 1;
            const w = Math.min(100, (Math.abs(d.desvio) / 0.5) * 100);
            return (
              <div key={d.s.id} className="flex items-center gap-2 text-[12.5px]">
                <span className="font-mono w-8 text-slate-500">#{String(idx).padStart(2, '0')}</span>
                <span className="flex-1 truncate">{d.s.edificio}</span>
                <div className="w-20 h-2 bg-slate-100 rounded overflow-hidden"><div className={cx('h-full', d.outlier ? 'bg-orange-500' : Math.abs(d.desvio) > 0.15 ? 'bg-amber-400' : 'bg-slate-400')} style={{ width: `${w}%` }} /></div>
                <span className={cx('w-14 text-right tabnum', d.outlier && 'text-orange-700 font-semibold')}>{ok(d.desvio) ? (d.desvio > 0 ? '+' : '') + (d.desvio * 100).toFixed(1) + '%' : '—'}</span>
              </div>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-2 mt-3 text-[12.5px] tabnum">
          <div className="rounded-lg border border-line p-2"><span className="text-slate-500 block text-[11px]">Antes da homogeneização (aprovados)</span>Média {fmt0(A.estatBruta.media)} · CV {pct1(A.estatBruta.cv)}</div>
          <div className="rounded-lg border border-line p-2"><span className="text-slate-500 block text-[11px]">IC 80% da média (t = {fmt3(A.t)})</span>{ok(A.icSemi) ? `${fmt0(A.media - A.icSemi)} a ${fmt0(A.media + A.icSemi)} R$/m²` : '—'}</div>
        </div>
      </Card>

      {/* Memória de homogeneização */}
      <Card title="Memória de homogeneização" icon={TrendingUp} sub={`VUhom = VUbruto × Fof × Fpc × Fav × Fvg${state.cfg.fatorArea ? ' × Far' : ''}  (fatores em forma de razão avaliando/elemento)`}>
        <div className="overflow-x-auto -mx-4 px-4">
          <table className="w-full text-[12px] tabnum min-w-[560px]">
            <thead><tr className="text-slate-500 text-left border-b border-line">
              <th className="py-1.5 pr-2">#</th><th className="pr-2">R$/m² bruto</th><th className="pr-2">Fof</th><th className="pr-2">Fpc</th><th className="pr-2">Fav</th><th className="pr-2">Fvg</th>{state.cfg.fatorArea && <th className="pr-2">Far</th>}<th className="pr-2">Produto</th><th className="pr-2">R$/m² hom.</th><th>Uso</th>
            </tr></thead>
            <tbody>
              {A.aprovadas.map((l) => {
                const idx = state.amostras.findIndex((x) => x.id === l.s.id) + 1;
                const fora = l.f.prod < 0.8 || l.f.prod > 1.25;
                const m = l.f.manual;
                return (
                  <tr key={l.s.id} className="border-b border-line/60">
                    <td className="py-1.5 pr-2 font-mono">{String(idx).padStart(2, '0')}</td>
                    <td className="pr-2">{fu(l.vb)}</td>
                    <td className={cx('pr-2', m.of && 'text-acc font-semibold')}>{fmt3(l.f.of)}</td>
                    <td className={cx('pr-2', m.pc && 'text-acc font-semibold')}>{fmt3(l.f.pc)}</td>
                    <td className={cx('pr-2', m.av && 'text-acc font-semibold')}>{fmt3(l.f.av)}</td>
                    <td className={cx('pr-2', m.vg && 'text-acc font-semibold')}>{fmt3(l.f.vg)}</td>
                    {state.cfg.fatorArea && <td className={cx('pr-2', m.ar && 'text-acc font-semibold')}>{fmt3(l.f.ar)}</td>}
                    <td className={cx('pr-2', fora && 'text-amber-700 font-semibold')}>{fmt3(l.f.prod)}</td>
                    <td className="pr-2 font-semibold">{fu(l.vh)}</td>
                    <td>{usadosIds.has(l.s.id) ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <XCircle className="w-4 h-4 text-orange-600" />}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[11.5px] text-slate-500 mt-2">Em azul: fator definido manualmente. Em laranja: produto fora de 0,80–1,25 (impede Grau III no item 4).</p>
      </Card>

      {/* Fundamentação */}
      <Card title={`Grau de fundamentação: ${A.fund.label}`} icon={Award} sub="NBR 14.653-2 — tratamento por fatores (enquadramento conservador)">
        <div className="flex flex-col gap-2">
          {A.fund.itens.map((it) => (
            <div key={it.n} className="rounded-lg border border-line p-2.5">
              <div className="flex items-start gap-2">
                <span className="font-mono text-[12px] text-slate-500 mt-0.5">{it.n}</span>
                <span className="flex-1 text-[13.5px] font-medium leading-snug">{it.nome}</span>
                <Badge cor={it.grau === 3 ? 'verde' : it.grau === 2 ? 'azul' : it.grau === 1 ? 'amarelo' : 'vermelho'}>{it.grau ? ['', 'I', 'II', 'III'][it.grau] : '—'}</Badge>
              </div>
              <div className="grid grid-cols-3 gap-1 mt-2 text-[11px] leading-tight">
                {[3, 2, 1].map((g) => (
                  <div key={g} className={cx('rounded border px-1.5 py-1', it.grau === g ? 'border-ink bg-ink text-white' : it.grau > g ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-line text-slate-500')}>
                    <b>{['', 'I', 'II', 'III'][g]}:</b> {it.crit[g]}
                  </div>
                ))}
              </div>
              <div className="text-[12px] text-slate-600 mt-1.5">{it.obs}</div>
            </div>
          ))}
        </div>
        <div className="text-[12.5px] text-slate-600 mt-3">
          Pontuação: <b>{A.fund.pts}</b>. Grau III: ≥ 10 pts, itens 2 e 4 em III e demais ≥ II. Grau II: ≥ 6 pts, itens 2 e 4 ≥ II e demais ≥ I. Grau I: ≥ 4 pts, todos ≥ I.
        </div>
        {A.fund.bloqueio.length > 0 && (
          <ul className="mt-2 text-[12.5px] text-amber-800 list-disc pl-5">{A.fund.bloqueio.map((b) => <li key={b}>{b}</li>)}</ul>
        )}
        <p className="text-[12px] text-slate-500 mt-2 border-t border-line pt-2">Atenção: a NBR 14.653-2 pede que os fatores de homogeneização sejam fundamentados (estudos/publicações de entidades técnicas para a região). Os coeficientes deste app são parâmetros do avaliador e precisam ser justificados no laudo para sustentar Grau II ou III.</p>
      </Card>

      {/* Parâmetros */}
      <Card title="Parâmetros dos fatores" icon={SlidersHorizontal} sub="Coeficientes transparentes e editáveis" right={<button type="button" className="text-acc text-[13px] font-medium flex items-center gap-1 h-8" onClick={() => setParams(!params)}>{params ? 'Ocultar' : 'Editar'}<ChevronDown className={cx('w-4 h-4 transition', params && 'rotate-180')} /></button>}>
        {!params ? (
          <p className="text-[12.5px] text-slate-600 tabnum">Fof oferta {fmt2(num(A.cfg.fOferta))} · padrão {[1, 2, 3, 4, 5].map((n) => fmt2(num(state.cfg.coefPadrao[n]))).join('/')} · vista {VISTAS.map((v) => fmt2(num(state.cfg.coefVista[v.id]))).join('/')} · andar {fmt2(num(state.cfg.andarPct))}%/pav. · vaga {fmt2(num(state.cfg.vagaPct))}% (teto {num(state.cfg.vagaTeto) || '—'}){state.cfg.fatorArea ? ' · fator área ligado' : ''}</p>
        ) : <Parametros state={state} set={set} />}
      </Card>

      {/* Diagnóstico de mercado */}
      <Card title="Diagnóstico de mercado" icon={TrendingUp} sub="Exigido no laudo pela NBR 14.653-1">
        <div className="flex flex-col gap-3">
          <Field label="Desempenho do mercado"><Segmented small value={state.mercado.desempenho} onChange={(v) => set((s) => ({ ...s, mercado: { ...s.mercado, desempenho: v } }))} options={DESEMPENHO} /></Field>
          <Field label="Liquidez do imóvel"><Segmented small value={state.mercado.liquidez} onChange={(v) => set((s) => ({ ...s, mercado: { ...s.mercado, liquidez: v } }))} options={LIQUIDEZ} /></Field>
          <Field label="Comentário (absorção, oferta concorrente, tempo médio de venda)"><TextArea value={state.mercado.obs} onChange={(v) => set((s) => ({ ...s, mercado: { ...s.mercado, obs: v } }))} /></Field>
        </div>
      </Card>

      <EditarModal amostra={editar} onClose={() => setEditar(null)} onSave={salvarEdicao} state={state} />
      <ConferirModal linha={conf} idx={conf ? state.amostras.findIndex((x) => x.id === conf.s.id) + 1 : 0} onClose={() => setConferir(null)} updAmostra={updAmostra} avisar={avisar} im={im} />
      <ImportarModal open={importar} onClose={() => setImportar(false)} cat={cat} onImport={(lista) => { set((s) => ({ ...s, amostras: [...s.amostras, ...lista] })); setImportar(false); setFiltro('pendentes'); avisar(`${lista.length} dado(s) importado(s) em quarentena.`); }} im={im} />
    </div>
  );
}

function ArbitrioBar({ A }) {
  const lo = A.res.inf, hi = A.res.sup, span = hi - lo;
  const pos = (v) => `${Math.max(0, Math.min(100, ((v - lo) / span) * 100))}%`;
  return (
    <div className="mt-3">
      <div className="relative h-3 rounded-full bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200">
        {ok(A.res.icInf) && <div className="absolute top-0 h-full bg-acc/40 rounded-full" style={{ left: pos(A.res.icInf), width: `calc(${pos(A.res.icSup)} - ${pos(A.res.icInf)})` }} />}
        <div className="absolute -top-1 w-1 h-5 bg-ink rounded" style={{ left: 'calc(50% - 2px)' }} />
      </div>
      <div className="flex justify-between text-[10.5px] text-slate-500 mt-1"><span>−15%</span><span>faixa azul = IC 80%</span><span>+15%</span></div>
    </div>
  );
}

function Parametros({ state, set }) {
  const c = state.cfg;
  const setC = (k, v) => set((s) => ({ ...s, cfg: { ...s.cfg, [k]: v } }));
  const setSub = (grp, k, v) => set((s) => ({ ...s, cfg: { ...s.cfg, [grp]: { ...s.cfg[grp], [k]: v } } }));
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fator oferta venda (Fof)" hint="Transações efetivadas usam 1,00"><NumIn v={c.fOferta} on={(v) => setC('fOferta', v)} /></Field>
        <Field label="Fator oferta locação" hint="Margem de negociação do aluguel"><NumIn v={c.fOfertaLoc} on={(v) => setC('fOfertaLoc', v)} /></Field>
        <Field label="Rentabilidade ref. mín. % a.a." hint="Aluguel × 12 ÷ valor de venda"><NumIn v={c.rendaRef?.min} on={(v) => setSub('rendaRef', 'min', v)} /></Field>
        <Field label="Rentabilidade ref. máx. % a.a." hint="Critério adotado — calibrar"><NumIn v={c.rendaRef?.max} on={(v) => setSub('rendaRef', 'max', v)} /></Field>
        <Field label="Saneamento ± % da média" hint="Critério adotado (prática de mercado)"><NumIn v={c.saneamentoPct} on={(v) => setC('saneamentoPct', v)} /></Field>
        <Field label="Andar: % por pavimento"><NumIn v={c.andarPct} on={(v) => setC('andarPct', v)} /></Field>
        <Field label="Andar: teto (pavimento)"><NumIn v={c.andarTeto} on={(v) => setC('andarTeto', v)} /></Field>
        <Field label="Vagas: % por vaga"><NumIn v={c.vagaPct} on={(v) => setC('vagaPct', v)} /></Field>
        <Field label="Vagas: teto" hint="Acima disso não soma valor"><NumIn v={c.vagaTeto} on={(v) => setC('vagaTeto', v)} /></Field>
        <Field label="Campo de arbítrio ± %" hint="NBR 14.653-2: 15%"><Input value="15" onChange={() => {}} disabled /></Field>
      </div>
      <Toggle on={c.graficoFipezap !== false} onChange={(v) => setC('graficoFipezap', v)} label="Gráfico de evolução de preços (FipeZAP)" desc="Inclui nos documentos a série oficial do Índice FipeZAP para o município do Rio de Janeiro, com fonte e data de acesso." />
      <Toggle on={c.usarVistaOrient !== false} onChange={(v) => setC('usarVistaOrient', v)} label="Fatores de vista e insolação" desc="Desligue quando a vista e a orientação dos dados de mercado não puderem ser verificadas. A vista e a orientação do avaliando continuam registradas no laudo." />
      <Toggle on={!!c.fatorArea} onChange={(v) => setC('fatorArea', v)} label="Fator área (Far)" desc="Recomendado para casas e amostras com áreas muito diferentes. Far = (área elemento ÷ área avaliando)^n, n = 1/8 até 30% de diferença e 1/4 acima." />
      <div>
        <div className="text-[12.5px] font-medium text-slate-600 mb-1.5">Coeficientes de padrão (1 a 5)</div>
        <div className="grid grid-cols-5 gap-1.5">{PADROES.map((p) => <Field key={p.n} label={`${p.n}`}><NumIn v={c.coefPadrao[p.n]} on={(v) => setSub('coefPadrao', p.n, v)} /></Field>)}</div>
      </div>
      <div>
        <div className="text-[12.5px] font-medium text-slate-600 mb-1.5">Coeficientes de vista</div>
        <div className="grid grid-cols-2 gap-1.5">{VISTAS.map((o) => <Field key={o.id} label={o.curto}><NumIn v={c.coefVista[o.id]} on={(v) => setSub('coefVista', o.id, v)} /></Field>)}</div>
      </div>
      <div>
        <div className="text-[12.5px] font-medium text-slate-600 mb-1.5">Coeficientes de insolação (orientação)</div>
        <div className="grid grid-cols-2 gap-1.5">{ORIENTACOES.map((o) => <Field key={o.id} label={o.curto}><NumIn v={c.coefOrient[o.id]} on={(v) => setSub('coefOrient', o.id, v)} /></Field>)}</div>
      </div>
      <p className="text-[12px] text-slate-500">Fpc = coef(avaliando) ÷ coef(elemento). Fav = vista × insolação × andar, na mesma forma de razão. Fvg = (1 + k·vagas avaliando) ÷ (1 + k·vagas elemento), com vagas limitadas ao teto. Campos em branco no elemento (vista, orientação, andar) resultam em fator neutro 1,000.</p>
    </div>
  );
}

function NumIn({ v, on }) {
  return <Input numeric value={typeof v === 'number' ? String(v).replace('.', ',') : v} onChange={on} />;
}

function EditarModal({ amostra, onClose, onSave, state }) {
  const [a, setA] = useState(null);
  const [lastId, setLastId] = useState(null);
  if (amostra && amostra.id !== lastId) {
    setA(amostra);
    setLastId(amostra.id);
  }
  if (!amostra && lastId) setLastId(null);
  if (!amostra || !a) return null;
  const up = (k, v) => setA((x) => ({ ...x, [k]: v }));
  const upO = (k, v) => setA((x) => ({ ...x, overrides: { ...x.overrides, [k]: v } }));
  const f = fatores(a, state.imovel, state.padrao, state.cfg);
  const vb = vuBruto(a);
  const novo = !state.amostras.find((x) => x.id === a.id);
  const valido = ok(num(a.area)) && num(a.area) > 0 && ok(money(a.valor)) && money(a.valor) > 0;
  return (
    <Modal open onClose={onClose} title={novo ? 'Novo dado de mercado' : 'Editar dado de mercado'} wide
      footer={<><Button onClick={onClose}>Cancelar</Button><Button variant="primary" disabled={!valido} onClick={() => onSave(a)}>{novo ? 'Inserir (pendente)' : 'Salvar'}</Button></>}>
      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2"><SeletorLocal cat={state.catalogo} valor={a} compacto onChange={(patch) => setA((x) => ({ ...x, ...patch }))} /></div>
        <Field label="Tipologia" className="col-span-2"><Segmented small value={a.tipo} onChange={(v) => up('tipo', v)} options={TIPOLOGIAS} /></Field>
        <Field label="Área privativa (m²)" preview={ok(num(a.area)) ? `${fmt2(num(a.area))} m²` : null}><Input numeric value={a.area} onChange={(v) => up('area', v)} /></Field>
        <Field label={a.negocio === 'locacao' ? 'Aluguel mensal (R$, sem cond. e IPTU)' : 'Valor (R$)'} preview={ok(money(a.valor)) ? brl(money(a.valor)) : null}><Input numeric value={a.valor} onChange={(v) => up('valor', v)} /></Field>
        <Field label="Natureza" className="col-span-2"><Segmented small value={a.natureza} onChange={(v) => up('natureza', v)} options={[{ id: 'oferta', label: 'Oferta' }, { id: 'transacao', label: 'Transação efetivada' }]} /></Field>
        <Field label="Andar"><Input numeric value={a.andar} onChange={(v) => up('andar', v)} /></Field>
        <Field label="Vagas"><Input numeric value={a.vagas} onChange={(v) => up('vagas', v)} /></Field>
        <Field label="Padrão (1 a 5)" className="col-span-2"><Segmented small value={a.padrao} onChange={(v) => up('padrao', v)} options={PADROES.map((p) => ({ id: String(p.n), label: `${p.n} · ${p.nome.split(' /')[0]}` }))} /></Field>
        <Field label="Vista"><Select value={a.vista} onChange={(v) => up('vista', v)} options={VISTAS.map((v) => ({ id: v.id, label: v.curto }))} placeholder="Não informada" /></Field>
        <Field label="Orientação"><Select value={a.orientacao} onChange={(v) => up('orientacao', v)} options={ORIENTACOES.map((v) => ({ id: v.id, label: v.curto }))} placeholder="Não informada" /></Field>
        <Field label="Fonte / Link do anúncio" className="col-span-2" hint="Cole o endereço completo do anúncio (https://…). Sem link, o dado não pode ser conferido por quem lê o estudo."><Input value={a.fonte} onChange={(v) => setA((x) => ({ ...x, fonte: v, acessoEm: x.acessoEm || (/^https?:\/\//i.test(v) ? new Date().toISOString().slice(0, 10) : x.acessoEm) }))} placeholder="https://…" /></Field>
        <Field label="Data de acesso ao anúncio"><Input type="date" value={a.acessoEm || ''} onChange={(v) => up('acessoEm', v)} /></Field>
        <Field label="Foto do anúncio" hint="Print ou foto principal do anúncio">
          <div className="flex items-center gap-2">
            {a.foto && <img src={a.foto} alt="" className="w-16 h-12 object-cover rounded border border-line" />}
            <label className="inline-flex items-center h-11 px-3 rounded-lg border border-line text-[13.5px] font-medium cursor-pointer">{a.foto ? 'Trocar' : 'Anexar'}<input type="file" accept="image/*" className="hidden" onChange={async (e) => { const f = e.target.files[0]; if (!f) return; try { const r = await comprimirImagem(f, { max: 900, qualidade: 0.72 }); up('foto', r.data); } catch { /* formato não suportado */ } }} /></label>
            {a.foto && <button type="button" className="text-[13px] text-red-700" onClick={() => up('foto', '')}>Remover</button>}
          </div>
        </Field>
        <div className="col-span-2"><Toggle on={a.vistoriado} onChange={(v) => up('vistoriado', v)} label="Elemento vistoriado/fotografado pelo avaliador" desc="Requisito do Grau III no item 3 (identificação dos dados)" /></div>
        <Field label="Observações" className="col-span-2"><Input value={a.obs} onChange={(v) => up('obs', v)} /></Field>
      </div>
      <div className="mt-4 rounded-lg border border-line p-3 bg-slate-50">
        <div className="text-[12.5px] font-medium mb-2">Fatores (deixe em branco para usar o cálculo automático)</div>
        <div className="grid grid-cols-4 gap-2">
          {[['of', 'Fof'], ['pc', 'Fpc'], ['av', 'Fav'], ['vg', 'Fvg'], ...(state.cfg.fatorArea ? [['ar', 'Far']] : [])].map(([k, l]) => (
            <Field key={k} label={l} hint={`auto ${fmt3(f.auto[k])}`}><Input numeric value={a.overrides?.[k] ?? ''} onChange={(v) => upO(k, v)} placeholder={fmt3(f.auto[k])} /></Field>
          ))}
        </div>
        <div className="text-[12.5px] text-slate-600 mt-2 tabnum">Fav = vista {fmt3(f.partes.vista)} × insolação {fmt3(f.partes.orient)} × andar {fmt3(f.partes.andar)}<br />R$/m² bruto {fmt0(vb)} × produto {fmt3(f.prod)} = <b>{fmt0(vb * f.prod)} R$/m²</b></div>
      </div>
    </Modal>
  );
}

function ConferirModal({ linha, idx, onClose, updAmostra, avisar, im }) {
  if (!linha) return null;
  const s = linha.s;
  const ch = s.checks || {};
  const setCh = (k, v) => updAmostra(s.id, (a) => ({ ...a, checks: { ...a.checks, [k]: v } }));
  const todos = ch.fonte && ch.area && ch.tipologia;
  const fonteLink = /^https:\/\//i.test(s.fonte || '') ? s.fonte : null;
  return (
    <Modal open onClose={onClose} title={`Conferir e Aprovar Dado #${String(idx).padStart(2, '0')}`}
      footer={<>
        <Button variant="danger" icon={Ban} onClick={() => { updAmostra(s.id, (a) => ({ ...a, status: 'descartado' })); onClose(); avisar('Dado descartado.'); }}>Descartar</Button>
        {s.status === 'aprovado'
          ? <Button icon={RotateCcw} onClick={() => { updAmostra(s.id, (a) => ({ ...a, status: 'pendente' })); onClose(); }}>Voltar p/ pendente</Button>
          : <Button variant="success" icon={ShieldCheck} disabled={!todos} onClick={() => { updAmostra(s.id, (a) => ({ ...a, status: 'aprovado' })); onClose(); avisar('Dado aprovado e incluído na amostra.'); }}>Aprovar</Button>}
      </>}>
      <div className="rounded-lg bg-slate-50 border border-line p-3 text-[13px] tabnum">
        <div className="font-semibold text-[14.5px]">{s.edificio}</div>
        <div className="text-slate-600">{s.tipo} · {fmt2(num(s.area))} m² · {brl(money(s.valor))} · {fmt0(linha.vb)} R$/m²</div>
        <div className="text-slate-600">Andar {s.andar || '—'} · {s.vagas || 0} vaga(s) · padrão {s.padrao || '—'} · {s.natureza === 'transacao' ? 'transação' : 'oferta'}</div>
        <div className="text-slate-600 break-all">Fonte: {fonteLink ? <a href={fonteLink} target="_blank" rel="noopener noreferrer" className="text-acc underline">{s.fonte}</a> : s.fonte || '—'}{s.acessoEm ? ` · acesso em ${s.acessoEm.split('-').reverse().join('/')}` : ''}</div>
        {s.foto && <img src={s.foto} alt="Foto do anúncio" className="mt-2 w-full max-w-xs rounded border border-line" />}
        {(!fonteLink || !s.foto) && <div className="mt-2 text-[12.5px] text-amber-800">{!fonteLink ? 'Falta o link do anúncio. ' : ''}{!s.foto ? 'Falta a foto do anúncio.' : ''} Edite o dado para completar.</div>}
      </div>
      {linha.alertas.length > 0 && (
        <ul className="mt-3 flex flex-col gap-1.5">
          {linha.alertas.map((a, i) => <li key={i} className={cx('flex gap-2 text-[13px] rounded-lg px-2.5 py-2', a.sev === 'alta' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-900')}><AlertTriangle className="w-4 h-4 shrink-0 mt-px" />{a.msg}</li>)}
        </ul>
      )}
      <div className="flex flex-col gap-2 mt-3">
        <Toggle on={ch.fonte} onChange={(v) => setCh('fonte', v)} label="Fonte / Link / Registro verificado" />
        <Toggle on={ch.area} onChange={(v) => setCh('area', v)} label="Área privativa real confirmada" desc="Sem somar vagas/varanda não averbada" />
        <Toggle on={ch.tipologia} onChange={(v) => setCh('tipologia', v)} label="Tipologia compatível e padrão (1 a 5) confirmado" desc={`Sem misturar cobertura/garden com tipo — avaliando: ${im.tipologia}`} />
      </div>
      {!todos && s.status !== 'aprovado' && <p className="text-[12.5px] text-slate-500 mt-2">As 3 verificações são obrigatórias para aprovar.</p>}
    </Modal>
  );
}

function mapTipo(t) {
  const x = String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/gard/.test(x)) return 'Garden';
  if (/cob/.test(x) && /(dup|tri)/.test(x)) return 'Cobertura Duplex/Triplex';
  if (/cob/.test(x)) return 'Cobertura Linear';
  return 'Apartamento Tipo';
}

export function parseLote(txt, bairro, cat) {
  const out = [], erros = [];
  String(txt || '').split(/\r?\n/).forEach((linha, i) => {
    if (!linha.trim()) return;
    const sep = linha.includes('|') ? '|' : linha.includes('\t') ? '\t' : ';';
    const c = linha.split(sep).map((x) => x.trim());
    const area = parseBR(c[2]), valor = parseBR(c[3], { thousandsDot: true });
    if (!ok(area) || !ok(valor)) {
      if (i === 0 && /edif|area|área|valor/i.test(linha)) return; // cabeçalho
      erros.push(`Linha ${i + 1}: área ou valor inválido`);
      return;
    }
    const p = parseInt(c[6], 10);
    out.push(novaAmostra({
      edificio: c[0] || '', tipo: mapTipo(c[1]), area: String(area).replace('.', ','), valor: String(Math.round(valor)), andar: (c[4] || '').replace(/[^\d]/g, ''),
      vagas: (c[5] || '').replace(/[^\d]/g, ''), padrao: p >= 1 && p <= 5 ? String(p) : '', fonte: (c[7] || '').trim(), micro: cat ? microPorNome(cat, c[8]) : '', bloco: (c[9] || '').trim(), coluna: (c[10] || '').trim(), bairro,
    }));
  });
  return { out, erros };
}

function ImportarModal({ open, onClose, onImport, im, cat }) {
  const [txt, setTxt] = useState('');
  const { out, erros } = useMemo(() => parseLote(txt, im.bairro, cat), [txt, im.bairro, cat]);
  return (
    <Modal open={open} onClose={onClose} title="Importar Lista em Lote" wide
      footer={<><Button onClick={onClose}>Cancelar</Button><Button variant="primary" disabled={!out.length} onClick={() => { onImport(out); setTxt(''); }}>Importar {out.length || ''} em quarentena</Button></>}>
      <p className="text-[13px] text-slate-600">Cole linhas de planilha (tabulação), CSV com ponto e vírgula ou barras verticais, nesta ordem:</p>
      <code className="block text-[12px] bg-slate-100 rounded px-2 py-1.5 mt-1.5 break-words">Edifício | Tipo | Área m² | Valor R$ | Andar | Vagas | Padrão 1-5 | Fonte/Link | Microrregião* | Bloco* | Coluna*</code>
      <p className="text-[11.5px] text-slate-500 mt-1">* opcionais. Microrregião pelo nome (ex.: Península, Jardim Oceânico).</p>
      <textarea className="w-full mt-3 h-44 px-3 py-2 rounded-lg border border-line font-mono text-[13px] outline-none focus:border-acc" value={txt} onChange={(e) => setTxt(e.target.value)}
        placeholder={'Ed. Exemplo | Tipo | 120 | 1.650.000 | 9 | 2 | 3 | https://...\nEd. Outro | Cobertura Linear | 210,5 | 3.200.000 | 15 | 3 | 4 | Corretor X'} />
      <div className="mt-2 text-[12.5px] tabnum">
        <span className="text-emerald-700 font-medium">{out.length} linha(s) válida(s)</span>
        {erros.length > 0 && <span className="text-red-700"> · {erros.length} com erro</span>}
      </div>
      {erros.length > 0 && <ul className="text-[12px] text-red-700 mt-1 max-h-20 overflow-auto">{erros.map((e) => <li key={e}>{e}</li>)}</ul>}
      {out.length > 0 && (
        <div className="mt-2 max-h-40 overflow-auto border border-line rounded-lg">
          <table className="w-full text-[11.5px] tabnum">
            <tbody>{out.slice(0, 50).map((s, i) => <tr key={s.id} className="border-b border-line/60"><td className="px-2 py-1 font-mono text-slate-400">{i + 1}</td><td className="px-1">{s.edificio}</td><td className="px-1">{s.tipo}</td><td className="px-1 text-acc">{nomeMicro(cat, s.micro)}</td><td className="px-1 text-right">{s.area}</td><td className="px-1 text-right">{brl(money(s.valor))}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      <p className="text-[12px] text-slate-500 mt-2">Todos entram como PENDENTE DE CONFERÊNCIA. Vista e orientação dos elementos importados ficam em branco (fator neutro) — edite para refinar.</p>
    </Modal>
  );
}

export default function Step4(props) {
  const { state, set, analise, analiseLoc } = props;
  const aba = state.cfg.abaMercado === 'locacao' ? 'locacao' : 'venda';
  const neg = (a) => (a.negocio === 'locacao' ? 'locacao' : 'venda');
  const stateV = useMemo(() => ({ ...state, amostras: state.amostras.filter((a) => neg(a) === aba) }), [state, aba]);
  const setV = (fn) => set((s) => {
    const outros = s.amostras.filter((a) => neg(a) !== aba);
    const v = { ...s, amostras: s.amostras.filter((a) => neg(a) === aba) };
    const r = typeof fn === 'function' ? fn(v) : fn;
    return { ...r, amostras: [...outros, ...r.amostras.map((a) => (neg(a) === aba ? a : { ...a, negocio: aba }))] };
  });
  const setAba = (v) => set((s) => ({ ...s, cfg: { ...s.cfg, abaMercado: v } }));
  const setIm = (k, val) => set((s) => ({ ...s, imovel: { ...s.imovel, [k]: val } }));
  const im = state.imovel;
  const nV = analise.contagem.coletados, nL = analiseLoc.contagem.coletados;
  return (
    <div className="flex flex-col gap-3">
      <Card title="Pesquisa de mercado" icon={Coins} sub="Venda e locação têm amostras, cálculos e documentos separados">
        <Segmented value={aba} onChange={setAba} options={[{ id: 'venda', label: `Venda (${nV})` }, { id: 'locacao', label: `Locação (${nL})` }]} />
        <div className="grid grid-cols-2 gap-2 mt-3">
          <Field label="Pretensão de venda (R$)" hint="Pedida do proprietário" preview={ok(money(im.precoPretendido)) ? brl(money(im.precoPretendido)) : null}><Input numeric value={im.precoPretendido || ''} onChange={(v) => setIm('precoPretendido', v)} /></Field>
          <Field label="Pretensão de aluguel (R$/mês)" hint="Sem condomínio e IPTU" preview={ok(money(im.aluguelPretendido)) ? brl(money(im.aluguelPretendido)) : null}><Input numeric value={im.aluguelPretendido || ''} onChange={(v) => setIm('aluguelPretendido', v)} /></Field>
        </div>
        <Rentabilidade state={state} A={analise} L={analiseLoc} />
      </Card>
      <Step4Inner key={aba} {...props} state={stateV} set={setV} analise={aba === 'locacao' ? analiseLoc : analise} />
    </div>
  );
}

function Rentabilidade({ state, A, L }) {
  const R = calcRentab(state, A, L);
  if (!R.linhas.length) return <p className="text-[12px] text-slate-500 mt-3">A rentabilidade bruta (aluguel × 12 ÷ valor de venda) aparece aqui quando houver avaliação de venda e de locação, ou as pretensões do proprietário.</p>;
  const cor = { dentro: 'text-emerald-700', abaixo: 'text-amber-700', acima: 'text-red-700' };
  return (
    <div className="mt-3 rounded-lg border border-line bg-slate-50 p-3">
      <div className="text-[12.5px] font-medium text-slate-600 mb-1.5">Rentabilidade bruta anual · referência adotada {fmt2(R.mn)}% a {fmt2(R.mx)}% a.a.</div>
      {R.linhas.map((x) => (
        <div key={x.id} className="flex justify-between gap-2 text-[13px] tabnum py-0.5">
          <span className="text-slate-600">{x.label}</span>
          <b className={cor[x.sit]}>{pct1(x.r)} a.a. {x.sit === 'dentro' ? '' : x.sit === 'abaixo' ? '↓' : '↑'}</b>
        </div>
      ))}
      {R.linhas.some((x) => x.sit !== 'dentro') && <p className="text-[12px] text-slate-600 mt-1.5">Fora da faixa: ou o aluguel, ou o valor de venda está fora do mercado. Acima da faixa, o aluguel está alto ou a venda está baixa. Abaixo da faixa, o contrário.</p>}
    </div>
  );
}
