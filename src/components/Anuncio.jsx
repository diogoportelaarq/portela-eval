import React, { useEffect, useMemo, useState } from 'react';
import { Copy, RefreshCw, ExternalLink, AlertTriangle } from 'lucide-react';
import { Card, Button, Field, Input, TextArea, Segmented, Toggle, cx } from './ui.jsx';
import { gerarAnuncio, posicaoPreco } from '../lib/anuncio.js';
import { brl, money, ok, pct1 } from '../lib/calc.js';
import { copiarTexto } from '../lib/platform.js';

/** Gerador de texto de anúncio para portais, a partir dos dados da vistoria e da avaliação. */
export default function Anuncio({ state, set, analise: A, analiseLoc: L, avisar }) {
  const im = state.imovel;
  const cfgA = state.cfg.anuncio || {};
  const setCfg = (patch) => set((s) => ({ ...s, cfg: { ...s.cfg, anuncio: { ...(s.cfg.anuncio || {}), ...patch } } }));
  const negocio = cfgA.negocio === 'locacao' ? 'locacao' : 'venda';
  const R = negocio === 'locacao' ? L.res : A.res;
  const pretensao = money(negocio === 'locacao' ? im.aluguelPretendido : im.precoPretendido);
  const origem = cfgA.origem || 'avaliado';
  const mostrarCondominio = cfgA.mostrarCondominio !== false;

  const preco = origem === 'pretensao' ? pretensao : origem === 'outro' ? money(cfgA.outro) : R.valorArredondado;
  const gerado = useMemo(() => gerarAnuncio(state, { negocio, preco, mostrarCondominio }), [state.imovel, state.fotos, state.padrao, negocio, preco, mostrarCondominio]);
  const [titulo, setTitulo] = useState(gerado.titulo);
  const [texto, setTexto] = useState(gerado.texto);
  useEffect(() => { setTitulo(gerado.titulo); setTexto(gerado.texto); }, [gerado]);

  const pos = posicaoPreco(preco, R);
  const copiar = async (t, msg) => { const c = await copiarTexto(t); avisar(c ? msg : 'Cópia bloqueada: selecione o texto e copie manualmente.', c ? 'ok' : 'aviso'); };
  const completo = `${titulo}\n\n${texto}`;

  return (
    <div className="flex flex-col gap-3">
      <Card title="Texto de anúncio" sub="Montado só com o que foi anotado na vistoria. Revise antes de publicar.">
        <div className="flex flex-col gap-3">
          <Field label="Negócio"><Segmented value={negocio} onChange={(v) => setCfg({ negocio: v })} options={[{ id: 'venda', label: 'Venda' }, { id: 'locacao', label: 'Locação' }]} /></Field>
          <Field label="Preço do anúncio">
            <Segmented value={origem} onChange={(v) => setCfg({ origem: v })} options={[
              { id: 'avaliado', label: `Avaliado (${ok(R.valorArredondado) ? brl(R.valorArredondado) : '—'})` },
              ...(ok(pretensao) ? [{ id: 'pretensao', label: `Pretensão (${brl(pretensao)})` }] : []),
              { id: 'outro', label: 'Outro' },
            ]} />
          </Field>
          {origem === 'outro' && <Field label={negocio === 'locacao' ? 'Aluguel (R$/mês)' : 'Valor de venda (R$)'}><Input numeric value={cfgA.outro || ''} onChange={(v) => setCfg({ outro: v })} placeholder="Ex.: 4.500.000" /></Field>}
          {pos && (
            <div className={cx('rounded-lg border px-3 py-2 text-[12.5px] flex gap-2', pos.sit === 'dentro' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-300 bg-amber-50 text-amber-900')}>
              {pos.sit !== 'dentro' && <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
              <span>Este preço está {pos.sit === 'dentro' ? 'dentro da faixa avaliada' : pos.sit === 'acima' ? 'acima da faixa avaliada' : 'abaixo da faixa avaliada'} ({brl(R.inf)} a {brl(R.sup)}), {pos.d > 0 ? '+' : ''}{pct1(pos.d * 100)} em relação ao valor central.{pos.sit === 'acima' ? ' Anúncio acima da faixa tende a ficar parado e a receber contrapropostas.' : ''}</span>
            </div>
          )}
          <Toggle on={mostrarCondominio} onChange={(v) => setCfg({ mostrarCondominio: v })} label="Mostrar o nome do condomínio" desc="Desligue para não identificar o imóvel no anúncio." />
        </div>
      </Card>

      <Card title="Anúncio pronto" right={<button type="button" className="text-acc text-[13px] font-medium flex items-center gap-1 h-8" onClick={() => { setTitulo(gerado.titulo); setTexto(gerado.texto); }}><RefreshCw className="w-4 h-4" />Refazer</button>}>
        <div className="flex flex-col gap-3">
          <Field label={`Título (${titulo.length}/100)`}><Input value={titulo} onChange={setTitulo} /></Field>
          <Field label="Descrição"><TextArea rows={18} value={texto} onChange={setTexto} /></Field>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button variant="primary" icon={Copy} onClick={() => copiar(completo, 'Anúncio copiado (título e descrição).')}>Copiar anúncio completo</Button>
            <Button icon={Copy} onClick={() => copiar(titulo, 'Título copiado.')}>Copiar só o título</Button>
            <a className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-lg border border-line text-[14.5px] font-medium" href={`https://wa.me/?text=${encodeURIComponent(completo)}`} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-[18px] h-[18px]" />WhatsApp</a>
          </div>
          <p className="text-[12px] text-slate-500">As edições feitas aqui valem para esta tela. Para mudar o anúncio de forma permanente, corrija os dados da vistoria (Etapa 1) e as observações. Endereço exato e número da unidade não entram no texto.</p>
        </div>
      </Card>
    </div>
  );
}
