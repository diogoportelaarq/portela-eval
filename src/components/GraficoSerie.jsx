import React from 'react';
import { FIPEZAP_RIO } from '../lib/fipezap-rio.js';
import { fmt0, fmt2, pct1, dataBR } from '../lib/calc.js';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const rotMes = (d) => { const [a, m] = d.split('-'); return `${MESES[Number(m) - 1]}/${a.slice(2)}`; };

/** Linha simples em SVG (sem bibliotecas), legível em PDF. chaves: campos de FIPEZAP_RIO.pontos. */
function Linhas({ pontos, chaves, cores, unidade, decimais = 0 }) {
  const W = 640, H = 210, L = 58, R = 14, T = 12, B = 28;
  const vals = pontos.flatMap((p) => chaves.map((k) => p[k])).filter((x) => typeof x === 'number');
  let mn = Math.min(...vals), mx = Math.max(...vals);
  const pad = (mx - mn) * 0.08 || 1; mn -= pad; mx += pad;
  const x = (i) => L + (i / (pontos.length - 1)) * (W - L - R);
  const y = (v) => T + (1 - (v - mn) / (mx - mn)) * (H - T - B);
  const ticks = 5, passo = (mx - mn) / (ticks - 1);
  const anos = pontos.map((p, i) => [p.d, i]).filter(([d]) => d.endsWith('-01'));
  const f = (v) => (decimais ? fmt2(v) : fmt0(v));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto', display: 'block' }} role="img">
      {Array.from({ length: ticks }, (_, i) => mn + i * passo).map((v, i) => (
        <g key={i}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e5e7eb" strokeWidth="1" />
          <text x={L - 6} y={y(v) + 3.5} fontSize="10" textAnchor="end" fill="#555">{f(v)}</text>
        </g>
      ))}
      {anos.map(([d, i]) => (
        <g key={d}>
          <line x1={x(i)} x2={x(i)} y1={H - B} y2={H - B + 4} stroke="#999" />
          <text x={x(i)} y={H - B + 15} fontSize="10" textAnchor="middle" fill="#555">{d.slice(0, 4)}</text>
        </g>
      ))}
      <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke="#999" />
      {chaves.map((k, ci) => (
        <polyline key={k} fill="none" stroke={cores[ci]} strokeWidth="2" points={pontos.map((p, i) => (typeof p[k] === 'number' ? `${x(i).toFixed(1)},${y(p[k]).toFixed(1)}` : null)).filter(Boolean).join(' ')} />
      ))}
      <text x={L} y={T - 2} fontSize="9.5" fill="#555">{unidade}</text>
    </svg>
  );
}

const variacao = (pontos, k, meses) => {
  const a = pontos[pontos.length - 1 - meses], b = pontos[pontos.length - 1];
  return a && b && a[k] && b[k] ? (b[k] / a[k] - 1) * 100 : NaN;
};

/** Gráfico de evolução de preços com fonte. tipo: 'venda' | 'locacao' | 'ambos'. */
export default function GraficoSerie({ tipo = 'venda', titulo }) {
  const S = FIPEZAP_RIO;
  const P = S.pontos;
  const ult = P[P.length - 1];
  const blocos = [];
  const cores = ['#14181f', '#b45309'];
  if (tipo !== 'locacao') blocos.push({ chaves: ['v', 'v4'], unidade: 'R$/m² (venda)', dec: 0, nome: 'Venda' });
  if (tipo !== 'venda') blocos.push({ chaves: ['l', 'l4'], unidade: 'R$/m² por mês (locação)', dec: 2, nome: 'Locação' });
  return (
    <div className="avoid-break" style={{ border: '1px solid #d1d5db', padding: '8px 10px', margin: '6px 0 4px' }}>
      <div style={{ fontWeight: 700, fontSize: 11.5, marginBottom: 2 }}>{titulo || S.titulo}</div>
      {blocos.map((b) => (
        <div key={b.nome} style={{ marginTop: 4 }}>
          <Linhas pontos={P} chaves={b.chaves} cores={cores} unidade={b.unidade} decimais={b.dec} />
          <div className="small" style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 2 }}>
            {b.chaves.map((k, i) => (
              <span key={k}><span style={{ display: 'inline-block', width: 14, height: 3, background: cores[i], verticalAlign: 'middle', marginRight: 4 }} />{S.legenda[k]}: <b>R$ {b.dec ? fmt2(ult[k]) : fmt0(ult[k])}</b> em {rotMes(ult.d)} ({pct1(variacao(P, k, 12))} em 12 meses; {pct1(variacao(P, k, 60))} em 5 anos)</span>
            ))}
          </div>
        </div>
      ))}
      <p className="small muted" style={{ marginTop: 6, marginBottom: 0 }}>
        <b>Fonte:</b> {S.fonte}. Página oficial: {S.url} · arquivo: {S.arquivo} · acesso em {dataBR(S.acessoEm)}. Período: {rotMes(P[0].d)} a {rotMes(ult.d)}. {S.nota}
      </p>
    </div>
  );
}
