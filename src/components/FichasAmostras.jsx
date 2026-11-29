import React from 'react';
import { nomeMicro } from '../lib/catalogo.js';
import { brl, fmt0, fmt2, num, money, dataBR } from '../lib/calc.js';

const chunk = (a, n) => { const out = []; for (let i = 0; i < a.length; i += n) out.push(a.slice(i, i + n)); return out; };
const ehLink = (s) => /^https?:\/\//i.test(String(s || '').trim());
const dominio = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

/**
 * Anexo com uma ficha por dado de mercado: foto do anúncio, link completo, data de acesso e valores.
 * linhas: itens de analisar().aprovadas; idxDe(id) devolve o número do dado na planilha.
 */
export default function FichasAmostras({ titulo, linhas, idxDe, usadosIds, loc, catalogo }) {
  if (!linhas.length) return null;
  return (
    <>
      {chunk(linhas, 1).map((par, gi) => (
        <div className="pdf-block" key={'ficha' + gi} data-break={gi === 0 ? 'before' : undefined}>
          {gi === 0 && (
            <>
              <h2>{titulo}</h2>
              <p className="small">Cada dado usado no cálculo tem abaixo a foto do anúncio, o endereço eletrônico completo da fonte e a data em que foi consultado. Anúncios podem sair do ar ou mudar de preço depois dessa data; os valores registrados são os vigentes na data de acesso.</p>
            </>
          )}
          {par.map((l) => {
            const s = l.s;
            const usado = usadosIds.has(s.id);
            return (
              <div key={s.id} className="avoid-break" style={{ display: 'grid', gridTemplateColumns: '42% 1fr', gap: 10, border: '1px solid #d1d5db', padding: 8, marginBottom: 8 }}>
                <div style={{ background: '#f3f4f6', minHeight: 120, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {s.foto ? <img src={s.foto} alt={`Foto do anúncio do dado ${idxDe(s.id)}`} style={{ width: '100%', height: 'auto', display: 'block' }} /> : <span className="small muted" style={{ padding: 8, textAlign: 'center' }}>Sem foto registrada</span>}
                </div>
                <div className="small" style={{ lineHeight: 1.45 }}>
                  <div style={{ fontSize: 12, fontWeight: 700 }}>Dado {idxDe(s.id)} — {s.edificio || '—'}</div>
                  <div className="muted">{[nomeMicro(catalogo, s.micro), s.bairro].filter(Boolean).join(' · ')}</div>
                  <div>{s.tipo} · {fmt0(num(s.area))} m² · {s.natureza === 'transacao' ? (loc ? 'locação efetivada' : 'venda efetivada') : 'oferta'}</div>
                  <div><b>{brl(money(s.valor))}{loc ? '/mês' : ''}</b> · {loc ? `R$ ${fmt2(l.vb)}/m²/mês` : `R$ ${fmt0(l.vb)}/m²`} · {usado ? 'utilizado no cálculo' : 'saneado (fora do cálculo)'}</div>
                  <div style={{ marginTop: 3 }}><b>Fonte:</b> {ehLink(s.fonte) ? <>{dominio(s.fonte)}<br /><span style={{ wordBreak: 'break-all', fontSize: 8.5 }}>{s.fonte}</span></> : (s.fonte || 'não informada')}</div>
                  <div><b>Acesso em:</b> {s.acessoEm ? dataBR(s.acessoEm) : 'não registrado'}{s.vistoriado ? ' · vistoriado pelo avaliador' : ''}</div>
                  {s.obs && <div className="muted" style={{ marginTop: 3 }}>{s.obs}</div>}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
}

/** Problemas de rastreabilidade dos dados aprovados (para avisar e bloquear a emissão). */
export function auditarFontes(amostras) {
  const ap = amostras.filter((s) => s.status === 'aprovado');
  return {
    exemplos: ap.filter((s) => s.exemplo || /exemplo demonstrativo/i.test(s.fonte || '')),
    semLink: ap.filter((s) => !ehLink(s.fonte)),
    semFoto: ap.filter((s) => !s.foto),
    semData: ap.filter((s) => !s.acessoEm),
  };
}
