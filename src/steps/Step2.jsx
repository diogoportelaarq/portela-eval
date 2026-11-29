import React from 'react';
import { Layers, Check } from 'lucide-react';
import { Card } from '../components/ui.jsx';
import { PADROES } from '../lib/constants.js';
import { fmt3, num } from '../lib/calc.js';

export function PadraoBars({ n, size = 'md' }) {
  const h = size === 'sm' ? [6, 9, 12, 15, 18] : [10, 15, 20, 25, 30];
  return (
    <span className="inline-flex items-end gap-[3px]" aria-hidden>
      {h.map((x, i) => <span key={i} style={{ height: x }} className={`w-[5px] rounded-sm ${i < n ? 'bg-current' : 'bg-current opacity-20'}`} />)}
    </span>
  );
}

export default function Step2({ state, set }) {
  const coef = state.cfg.coefPadrao;
  const dist = [1, 2, 3, 4, 5].map((n) => state.amostras.filter((s) => s.status === 'aprovado' && String(s.padrao) === String(n)).length);
  return (
    <div className="flex flex-col gap-3">
      <Card title="Classifique o imóvel avaliando" icon={Layers} sub="A mesma escala é usada em cada dado da amostra para o Fator Padrão/Conservação (Fpc).">
        <div className="flex flex-col gap-2">
          {PADROES.map((p) => {
            const on = Number(state.padrao) === p.n;
            return (
              <button key={p.n} type="button" onClick={() => set((s) => ({ ...s, padrao: p.n }))} aria-pressed={on}
                className={`text-left rounded-xl border-2 p-3.5 transition-colors ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white active:bg-slate-50'}`}>
                <div className="flex items-center gap-3">
                  <span className={`w-10 h-10 rounded-lg flex items-center justify-center font-mono text-lg font-semibold shrink-0 ${on ? 'bg-white text-ink' : 'bg-slate-100 text-ink'}`}>{p.n}</span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-[15px] leading-tight">{p.nome}</div>
                    <div className={`text-[12.5px] ${on ? 'text-slate-300' : 'text-slate-500'}`}>{p.sub} · coef. {fmt3(num(coef[p.n]))}</div>
                  </div>
                  <span className={on ? 'text-white' : 'text-slate-700'}><PadraoBars n={p.n} /></span>
                  {on && <Check className="w-5 h-5" />}
                </div>
                <p className={`text-[13.5px] mt-2 leading-snug ${on ? 'text-slate-200' : 'text-slate-600'}`}>{p.desc}</p>
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="Comparação com a amostra aprovada" sub="Distribuição dos padrões nos dados já conferidos">
        <div className="flex flex-col gap-1.5">
          {PADROES.map((p, i) => {
            const max = Math.max(1, ...dist);
            return (
              <div key={p.n} className="flex items-center gap-2 text-[13px]">
                <span className="w-6 font-mono text-slate-500">{p.n}</span>
                <span className="w-36 sm:w-56 truncate">{p.nome}</span>
                <div className="flex-1 h-5 bg-slate-100 rounded relative">
                  <div className={`h-full rounded ${Number(state.padrao) === p.n ? 'bg-acc' : 'bg-slate-400'}`} style={{ width: `${(dist[i] / max) * 100}%` }} />
                </div>
                <span className="w-6 text-right tabnum">{dist[i]}</span>
              </div>
            );
          })}
        </div>
        <p className="text-[12.5px] text-slate-500 mt-3">Quanto mais dados no mesmo padrão do avaliando, menor o ajuste necessário e mais robusta a conclusão. Os coeficientes por nível são editáveis na Etapa 4 (Parâmetros dos fatores).</p>
      </Card>
    </div>
  );
}
