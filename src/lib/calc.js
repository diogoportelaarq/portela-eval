// Motor de cálculo — Método Comparativo Direto de Dados de Mercado (ABNT NBR 14.653-2)
import { CFG_PADRAO } from './constants.js';
import { norm as normCat } from './catalogo.js';

export const num = (v) => {
  if (v === null || v === undefined || v === '') return NaN;
  if (typeof v === 'number') return v;
  return parseBR(v);
};

/** Converte texto em número aceitando formato brasileiro ("1.250.000,00", "R$ 2.100.000", "120,5"). */
export function parseBR(input, { thousandsDot = false } = {}) {
  if (input === null || input === undefined) return NaN;
  if (typeof input === 'number') return input;
  let s = String(input).trim().replace(/[^\d,.\-]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else {
    const dots = (s.match(/\./g) || []).length;
    if (dots > 1) s = s.replace(/\./g, '');
    else if (dots === 1 && thousandsDot && /\.\d{3}$/.test(s)) s = s.replace('.', '');
  }
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : NaN;
}

export const ok = (n) => Number.isFinite(n);
export const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : NaN);
export function median(a) {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
export function stdev(a) {
  if (a.length < 2) return NaN;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
}

// t de Student unicaudal 90% (IC bicaudal de 80%)
const T90 = [null, 3.078, 1.886, 1.638, 1.533, 1.476, 1.44, 1.415, 1.397, 1.383, 1.372, 1.363, 1.356, 1.35, 1.345, 1.341, 1.337, 1.333, 1.33, 1.328, 1.325, 1.323, 1.321, 1.319, 1.318, 1.316, 1.315, 1.314, 1.313, 1.311, 1.31];
export function t80(df) {
  if (df < 1) return NaN;
  if (df <= 30) return T90[df];
  if (df <= 40) return 1.303;
  if (df <= 60) return 1.296;
  if (df <= 120) return 1.289;
  return 1.282;
}

/** Valores monetários: "1.750" é lido como mil setecentos e cinquenta (ponto = milhar). */
export const money = (v) => (typeof v === 'number' ? v : parseBR(v, { thousandsDot: true }));

export const vuBruto = (s) => {
  const a = num(s.area), v = money(s.valor);
  return ok(a) && ok(v) && a > 0 ? v / a : NaN;
};

const parseAndar = (a) => {
  const m = String(a ?? '').match(/\d+/);
  return m ? parseInt(m[0], 10) : NaN;
};

const round3 = (x) => Math.round(x * 1000) / 1000;

/** Fatores de homogeneização de um elemento em relação ao avaliando (forma razão: coef. avaliando / coef. elemento). */
export function fatores(s, im, padraoAval, cfg = CFG_PADRAO) {
  const ov = s.overrides || {};
  // Oferta
  const ofAuto = s.natureza === 'transacao' ? 1 : num(cfg.fOferta) > 0 ? num(cfg.fOferta) : 1;
  // Padrão / conservação
  const cp = cfg.coefPadrao || {};
  const pa = num(padraoAval), ps = num(s.padrao);
  const pcAuto = ok(pa) && ok(ps) && num(cp[pa]) > 0 && num(cp[ps]) > 0 ? num(cp[pa]) / num(cp[ps]) : 1;
  // Andar / vista / insolação
  const cv = cfg.coefVista || {}, co = cfg.coefOrient || {};
  const usaVO = cfg.usarVistaOrient !== false;
  const fVista = usaVO && im.vista && s.vista && num(cv[im.vista]) > 0 && num(cv[s.vista]) > 0 ? num(cv[im.vista]) / num(cv[s.vista]) : 1;
  const fOrient = usaVO && im.orientacao && s.orientacao && num(co[im.orientacao]) > 0 && num(co[s.orientacao]) > 0 ? num(co[im.orientacao]) / num(co[s.orientacao]) : 1;
  const aA = parseAndar(im.andar), aS = parseAndar(s.andar);
  const k = (num(cfg.andarPct) || 0) / 100, teto = num(cfg.andarTeto) || 20;
  const fAndar = ok(aA) && ok(aS) ? (1 + k * Math.min(aA, teto)) / (1 + k * Math.min(aS, teto)) : 1;
  const avAuto = fVista * fOrient * fAndar;
  // Vagas
  const kv = (num(cfg.vagaPct) || 0) / 100, vt = num(cfg.vagaTeto) > 0 ? num(cfg.vagaTeto) : 99;
  const vA = Math.min(num(im.vagas), vt), vS = Math.min(num(s.vagas), vt);
  const vgAuto = ok(vA) && ok(vS) ? (1 + kv * vA) / (1 + kv * vS) : 1;
  // Área (Abunahman) — opcional
  const arA = num(im.areaPrivativa), arS = num(s.area);
  let arAuto = 1;
  if (cfg.fatorArea && ok(arA) && ok(arS) && arA > 0 && arS > 0) {
    const r = arS / arA;
    arAuto = Math.pow(r, Math.abs(r - 1) <= 0.3 ? 0.125 : 0.25);
  }

  const pick = (o, auto) => (ok(num(o)) && num(o) > 0 ? num(o) : auto);
  const f = {
    of: round3(pick(ov.of, ofAuto)),
    pc: round3(pick(ov.pc, pcAuto)),
    av: round3(pick(ov.av, avAuto)),
    vg: round3(pick(ov.vg, vgAuto)),
    ar: round3(pick(ov.ar, arAuto)),
    manual: { of: ok(num(ov.of)), pc: ok(num(ov.pc)), av: ok(num(ov.av)), vg: ok(num(ov.vg)), ar: ok(num(ov.ar)) },
    auto: { of: round3(ofAuto), pc: round3(pcAuto), av: round3(avAuto), vg: round3(vgAuto), ar: round3(arAuto) },
    partes: { vista: round3(fVista), orient: round3(fOrient), andar: round3(fAndar) },
  };
  f.prod = f.of * f.pc * f.av * f.vg * f.ar;
  // Conjunto de ajustes sem o fator oferta (alguns avaliadores o tratam à parte)
  f.prodSemOferta = f.pc * f.av * f.vg * f.ar;
  return f;
}

const normTxt = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

/** Detectores automáticos sobre todos os elementos não descartados. */
export function detectar(amostras, im) {
  const ativos = amostras.filter((s) => s.status !== 'descartado');
  const vus = ativos.map(vuBruto).filter(ok);
  const med = median(vus);
  const alertas = {};
  const add = (id, a) => { (alertas[id] = alertas[id] || []).push(a); };

  for (const s of ativos) {
    const vu = vuBruto(s);
    if (!ok(vu)) add(s.id, { tipo: 'dados', sev: 'alta', msg: 'Área ou valor inválido — elemento não pode ser calculado.' });
    else if (ok(med) && ativos.length >= 3 && (vu > 1.5 * med || vu < 0.5 * med))
      add(s.id, { tipo: 'digitacao', sev: 'alta', msg: `Discrepância severa de R$/m² (${(vu / med).toFixed(2).replace('.', ',')}× a mediana) — verificar erro de digitação no valor ou na área privativa.` });
    if (im.micro && s.micro && s.micro !== im.micro)
      add(s.id, { tipo: 'regiao', sev: 'media', msg: 'Microrregião diferente da do avaliando — localização pode distorcer o R$/m² (orla × interior chegou a ~60% na validação).' });
    else if (im.micro && !s.micro)
      add(s.id, { tipo: 'regiao', sev: 'baixa', msg: 'Microrregião do elemento não informada.' });
    if (im.tipologia && s.tipo && s.tipo !== im.tipologia)
      add(s.id, { tipo: 'tipologia', sev: 'media', msg: `Tipologia incompatível: ${s.tipo} × avaliando ${im.tipologia}.` });
  }
  for (let i = 0; i < ativos.length; i++) {
    for (let j = i + 1; j < ativos.length; j++) {
      const a = ativos[i], b = ativos[j];
      const ea = normTxt(a.edificio), eb = normTxt(b.edificio);
      if (!ea || ea !== eb) continue;
      const da = Math.abs(num(a.area) - num(b.area));
      if (!(da <= 2)) continue;
      const mesmoAndar = String(a.andar ?? '').trim() !== '' && String(a.andar).trim() === String(b.andar ?? '').trim();
      const va = money(a.valor), vb = money(b.valor);
      const valorProx = ok(va) && ok(vb) && Math.abs(va - vb) / Math.max(va, vb) <= 0.05;
      if (mesmoAndar || valorProx) {
        const msg = 'Possível anúncio duplicado em portais diferentes — conferir antes de aprovar';
        add(a.id, { tipo: 'duplicado', sev: 'alta', msg, par: b.id });
        add(b.id, { tipo: 'duplicado', sev: 'alta', msg, par: a.id });
      }
    }
  }
  return { alertas, medianaBruta: med };
}

/** Saneamento iterativo (critério adotado ±X% da média) + estatística + fundamentação. */
export const negocioDe = (a) => (a && a.negocio === 'locacao' ? 'locacao' : 'venda');

export function analisar(stateIn, negocio = 'venda') {
  const state = { ...stateIn, amostras: (stateIn.amostras || []).filter((a) => negocioDe(a) === negocio) };
  const loc = negocio === 'locacao';
  const cfg = { ...CFG_PADRAO, ...(state.cfg || {}) };
  if (loc) cfg.fOferta = cfg.fOfertaLoc ?? CFG_PADRAO.fOfertaLoc;
  const im = state.imovel;
  const det = detectar(state.amostras, im);
  const linhas = state.amostras.map((s) => {
    const vb = vuBruto(s);
    const f = fatores(s, im, state.padrao, cfg);
    return { s, vb, f, vh: ok(vb) ? vb * f.prod : NaN, alertas: det.alertas[s.id] || [] };
  });
  const escopo = cfg.escopo || 'todos';
  const noEscopo = (x) => escopo === 'micro' ? !!im.micro && x.micro === im.micro
    : escopo === 'condominio' ? !!normCat(im.edificio) && normCat(x.edificio) === normCat(im.edificio) : true;
  const aprovadasTodas = linhas.filter((l) => l.s.status === 'aprovado' && ok(l.vh));
  const foraEscopo = aprovadasTodas.filter((l) => !noEscopo(l.s));
  const aprovadas = aprovadasTodas.filter((l) => noEscopo(l.s));
  const pct = (num(cfg.saneamentoPct) > 0 ? num(cfg.saneamentoPct) : 30) / 100;

  // Saneamento iterativo: remove fora de ±pct da média do conjunto corrente até estabilizar
  let conj = [...aprovadas];
  let iter = 0;
  const historico = [];
  while (conj.length >= 2 && iter < 20) {
    const m = mean(conj.map((l) => l.vh));
    const dentro = conj.filter((l) => Math.abs(l.vh - m) <= pct * m + 1e-9);
    historico.push({ iter: iter + 1, n: conj.length, media: m, removidos: conj.length - dentro.length });
    if (dentro.length === conj.length || dentro.length === 0) break;
    conj = dentro;
    iter++;
  }
  const usadosIds = new Set(conj.map((l) => l.s.id));
  const outliers = aprovadas.filter((l) => !usadosIds.has(l.s.id));
  const vals = conj.map((l) => l.vh);
  const media = mean(vals), mediana = median(vals), dp = stdev(vals);
  const cv = ok(dp) && media ? (dp / media) * 100 : NaN;
  const n = vals.length;
  const t = t80(n - 1);
  const icSemi = ok(dp) && ok(t) ? (t * dp) / Math.sqrt(n) : NaN;
  const amplitudeIC = ok(icSemi) && media ? ((2 * icSemi) / media) * 100 : NaN;

  const brutasAprov = aprovadas.map((l) => l.vb);
  const estatBruta = { media: mean(brutasAprov), mediana: median(brutasAprov), dp: stdev(brutasAprov) };
  estatBruta.cv = ok(estatBruta.dp) ? (estatBruta.dp / estatBruta.media) * 100 : NaN;

  const mediaRef = ok(media) ? media : mean(aprovadas.map((l) => l.vh));
  const desvios = aprovadas
    .map((l) => ({ ...l, desvio: ok(mediaRef) ? (l.vh - mediaRef) / mediaRef : NaN, outlier: !usadosIds.has(l.s.id) }))
    .sort((a, b) => Math.abs(b.desvio) - Math.abs(a.desvio));

  const area = num(im.areaPrivativa);
  const arb = num(cfg.arbitrioPct) / 100;
  const valorCentral = ok(media) && ok(area) ? media * area : NaN;
  const res = {
    valorCentral,
    valorArredondado: ok(valorCentral) ? (loc ? Math.round(valorCentral / 100) * 100 : Math.round(valorCentral / 1000) * 1000) : NaN,
    inf: valorCentral * (1 - arb),
    sup: valorCentral * (1 + arb),
    icInf: ok(icSemi) && ok(area) ? (media - icSemi) * area : NaN,
    icSup: ok(icSemi) && ok(area) ? (media + icSemi) * area : NaN,
  };

  const porMicro = {};
  for (const l of aprovadasTodas) {
    const k = l.s.micro || '';
    (porMicro[k] = porMicro[k] || { n: 0, soma: 0, vals: [] });
    porMicro[k].n++; porMicro[k].soma += l.vh; porMicro[k].vals.push(l.vh);
  }
  for (const k of Object.keys(porMicro)) porMicro[k].media = porMicro[k].soma / porMicro[k].n;
  const microsUsadas = [...new Set(conj.map((l) => l.s.micro || ''))];

  const contagem = {
    coletados: state.amostras.length,
    pendentes: state.amostras.filter((s) => s.status === 'pendente').length,
    aprovados: state.amostras.filter((s) => s.status === 'aprovado').length,
    descartados: state.amostras.filter((s) => s.status === 'descartado').length,
    outliers: outliers.length,
    comAlerta: linhas.filter((l) => l.alertas.length && l.s.status !== 'descartado').length,
    usados: n,
    foraEscopo: foraEscopo.length,
  };

  const fund = fundamentacao({ im, padrao: state.padrao, usados: conj, n, cfg });
  const precisao = grauPrecisao(amplitudeIC, n);

  return { negocio, loc, amostras: state.amostras, linhas, aprovadas, aprovadasTodas, foraEscopo, escopo, porMicro, microsUsadas, usados: conj, outliers, historico, desvios, media, mediana, dp, cv, n, t, icSemi, amplitudeIC, estatBruta, res, contagem, fund, precisao, cfg, medianaBruta: det.medianaBruta };
}

export function semaforoCV(cv) {
  if (!ok(cv)) return { cor: 'cinza', txt: 'Sem dados' };
  if (cv <= 15) return { cor: 'verde', txt: 'Amostra homogênea' };
  if (cv <= 25) return { cor: 'amarelo', txt: 'Dispersão moderada' };
  return { cor: 'vermelho', txt: 'Dispersão elevada' };
}

const filled = (v) => v !== undefined && v !== null && String(v).trim() !== '';

/**
 * Grau de fundamentação — Tratamento por fatores (NBR 14.653-2, tabela de graus de fundamentação
 * para tratamento por fatores e tabela de enquadramento). Implementação conservadora.
 */
export function fundamentacao({ im, padrao, usados, n, cfg = {} }) {
  const casa = /^Casa/.test(im.tipologia || '');
  const usaVO = cfg.usarVistaOrient !== false;
  const itens = [];
  // Item 1 — Caracterização do imóvel avaliando
  const usadosNoTrat = ['areaPrivativa', 'tipologia', 'vagas', ...(usaVO ? ['vista', 'orientacao'] : []), ...(casa ? [] : ['andar'])];
  const demais = ['edificio', 'endereco', 'bairro', 'areaTotal', 'idade', 'quartos', 'banheiros', 'condominio'];
  const tratOk = usadosNoTrat.every((k) => filled(im[k])) && filled(padrao);
  const todosOk = tratOk && demais.every((k) => filled(im[k]));
  const g1 = todosOk ? 3 : tratOk ? 2 : filled(im.areaPrivativa) ? 1 : 0;
  itens.push({ n: 1, nome: 'Caracterização do imóvel avaliando', grau: g1,
    crit: { 3: 'Completa quanto a todos os fatores analisados', 2: 'Completa quanto aos fatores utilizados no tratamento', 1: 'Adoção de situação paradigma' },
    obs: g1 === 3 ? 'Todos os campos de caracterização preenchidos.' : g1 === 2 ? 'Faltam campos não usados no tratamento (endereço, idade, área total, quartos etc.).' : `Faltam campos usados nos fatores: ${usadosNoTrat.filter((k) => !filled(im[k])).concat(filled(padrao) ? [] : ['padrao']).join(', ')}.` });

  // Item 2 — Quantidade mínima de dados efetivamente utilizados
  const g2 = n >= 12 ? 3 : n >= 5 ? 2 : n >= 3 ? 1 : 0;
  itens.push({ n: 2, nome: 'Quantidade mínima de dados de mercado efetivamente utilizados', grau: g2,
    crit: { 3: '12', 2: '5', 1: '3' }, obs: `${n} dado(s) aprovado(s) e mantido(s) após saneamento.` });

  // Item 3 — Identificação dos dados de mercado
  const charKeys = ['edificio', 'tipo', 'area', 'valor', 'vagas', 'padrao', 'fonte', ...(casa ? [] : ['andar']), ...(usaVO ? ['vista', 'orientacao'] : [])];
  const chars = (s) => charKeys.every((k) => filled(s[k]));
  const fatorChars = (s) => ['area', 'valor', 'padrao', 'vagas'].every((k) => filled(s[k]));
  const L = usados.map((l) => l.s);
  const g3 = !L.length ? 0 : L.every((s) => chars(s) && s.vistoriado) ? 3 : L.every(chars) ? 2 : L.every(fatorChars) ? 1 : 0;
  const nVist = L.filter((s) => s.vistoriado).length;
  itens.push({ n: 3, nome: 'Identificação dos dados de mercado', grau: g3,
    crit: { 3: 'Todas as características analisadas, com foto e características observadas pelo autor do laudo', 2: 'Todas as características dos dados analisadas', 1: 'Dados correspondentes aos fatores utilizados' },
    obs: `${L.filter(chars).length}/${L.length} com todas as características; ${nVist}/${L.length} vistoriados/fotografados pelo avaliador.` });

  // Item 4 — Intervalo admissível de ajuste para o conjunto de fatores
  const prods = usados.map((l) => l.f.prod);
  const dentro = (lo, hi) => prods.length > 0 && prods.every((p) => p >= lo - 1e-9 && p <= hi + 1e-9);
  let g4 = 0;
  if (dentro(0.8, 1.25)) g4 = 3;
  else if (dentro(0.5, 2.0)) g4 = 2;
  else if (n >= 5 && dentro(0.4, 2.5)) g4 = 1;
  const minP = prods.length ? Math.min(...prods) : NaN, maxP = prods.length ? Math.max(...prods) : NaN;
  itens.push({ n: 4, nome: 'Intervalo admissível de ajuste para o conjunto de fatores', grau: g4,
    crit: { 3: '0,80 a 1,25', 2: '0,50 a 2,00', 1: '0,40 a 2,50 (com menos de 5 dados: 0,80 a 1,25)' },
    obs: prods.length ? `Produto dos fatores entre ${minP.toFixed(3).replace('.', ',')} e ${maxP.toFixed(3).replace('.', ',')} (inclui fator oferta).` : 'Sem dados.' });

  const pts = itens.reduce((s, i) => s + i.grau, 0);
  const g = (k) => itens[k - 1].grau;
  let grau = 0;
  if (pts >= 10 && g(2) === 3 && g(4) === 3 && g(1) >= 2 && g(3) >= 2) grau = 3;
  else if (pts >= 6 && g(2) >= 2 && g(4) >= 2 && g(1) >= 1 && g(3) >= 1) grau = 2;
  else if (pts >= 4 && itens.every((i) => i.grau >= 1)) grau = 1;

  const bloqueio = [];
  if (grau < 3) {
    if (g(2) < 3) bloqueio.push(`Grau III exige ≥ 12 dados efetivamente utilizados (há ${n}).`);
    if (g(4) < 3) bloqueio.push('Grau III exige produto dos fatores de cada dado entre 0,80 e 1,25.');
    if (g(1) < 2 || g(3) < 2) bloqueio.push('Grau III exige itens 1 e 3 no mínimo em grau II.');
  }
  return { itens, pts, grau, label: grau ? ['', 'Grau I', 'Grau II', 'Grau III'][grau] : 'Não enquadrável', bloqueio };
}

/** Grau de precisão — amplitude do IC de 80% em torno da estimativa central. */
export function grauPrecisao(amp, n) {
  if (!ok(amp) || n < 2) return { grau: 0, label: 'Indeterminado', amp };
  const grau = amp <= 30 ? 3 : amp <= 40 ? 2 : amp <= 50 ? 1 : 0;
  return { grau, label: grau ? ['', 'Grau I', 'Grau II', 'Grau III'][grau] : 'Não enquadrável', amp };
}

// Formatação
const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const nf2 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf3 = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
export const brl = (v) => (ok(v) ? 'R$ ' + nf0.format(Math.round(v)) : '—');
export const brl2 = (v) => (ok(v) ? 'R$ ' + nf2.format(v) : '—');
export const fmt0 = (v) => (ok(v) ? nf0.format(v) : '—');
export const fmt2 = (v) => (ok(v) ? nf2.format(v) : '—');
export const fmt3 = (v) => (ok(v) ? nf3.format(v) : '—');
export const pct1 = (v) => (ok(v) ? nf2.format(v).replace(/0$/, '') + '%' : '—');
export const dataBR = (iso) => {
  if (!iso) return '—';
  const [y, m, d] = String(iso).split('-');
  return d && m && y ? `${d}/${m}/${y}` : iso;
};

/** Extenso simplificado de valores em reais (até centenas de milhões). */
export function extenso(valor) {
  if (!ok(valor)) return '';
  const v = Math.round(valor);
  const un = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const dz = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const ct = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  const tri = (n) => {
    if (n === 0) return '';
    if (n === 100) return 'cem';
    const c = Math.floor(n / 100), r = n % 100;
    const p = [];
    if (c) p.push(ct[c]);
    if (r) p.push(r < 20 ? un[r] : dz[Math.floor(r / 10)] + (r % 10 ? ' e ' + un[r % 10] : ''));
    return p.join(' e ');
  };
  if (v === 0) return 'zero reais';
  const mi = Math.floor(v / 1e6), mil = Math.floor((v % 1e6) / 1000), resto = v % 1000;
  const partes = [];
  if (mi) partes.push(tri(mi) + (mi === 1 ? ' milhão' : ' milhões'));
  if (mil) partes.push(mil === 1 ? 'mil' : tri(mil) + ' mil');
  if (resto) partes.push(tri(resto));
  const ult = resto || mil;
  const usaE = ult <= 100 || ult % 100 === 0;
  const txt = partes.length > 1 ? partes.slice(0, -1).join(', ') + (usaE ? ' e ' : ', ') + partes[partes.length - 1] : partes[0];
  const de = !resto && !mil && mi ? ' de' : '';
  return txt + de + (v === 1 ? ' real' : ' reais');
}

/** Rentabilidade bruta anual (aluguel × 12 ÷ venda) — cruzamento entre as avaliações. */
export function calcRentab(state, A, L) {
  const im = state.imovel, ref = state.cfg.rendaRef || { min: 4.5, max: 7 };
  const mn = num(ref.min), mx = num(ref.max);
  const y = (alug, venda) => (ok(alug) && ok(venda) && venda > 0 ? (alug * 12 / venda) * 100 : NaN);
  const linhas = [
    { id: 'aval', label: 'Avaliação (aluguel central ÷ venda central)', alug: L.res.valorCentral, venda: A.res.valorCentral },
    { id: 'pret', label: 'Pretensões do proprietário', alug: money(im.aluguelPretendido), venda: money(im.precoPretendido) },
    { id: 'pa', label: 'Aluguel pretendido ÷ venda avaliada', alug: money(im.aluguelPretendido), venda: A.res.valorCentral },
  ].map((x) => {
    const r = y(x.alug, x.venda);
    return { ...x, r, sit: !ok(r) ? null : r < mn ? 'abaixo' : r > mx ? 'acima' : 'dentro' };
  }).filter((x) => ok(x.r));
  // Valor de venda implícito pelo aluguel avaliado, na faixa de rentabilidade de referência
  const impl = ok(L.res.valorCentral) && mn > 0 && mx > 0 ? { de: L.res.valorCentral * 12 / (mx / 100), ate: L.res.valorCentral * 12 / (mn / 100) } : null;
  return { linhas, mn, mx, impl };
}

