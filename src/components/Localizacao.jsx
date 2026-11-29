import React, { useId, useState } from 'react';
import { MapPinned, Plus, Trash2, Settings2, RotateCcw, Building2 } from 'lucide-react';
import { Field, Input, Segmented, Modal, Button, Badge, cx } from './ui.jsx';
import { todasMicros, acharMicro, sugerirMicro, slug, CATALOGO_PADRAO } from '../lib/catalogo.js';

/** Seletor hierárquico: Região → Microrregião → Condomínio → Prédio/Bloco → Coluna. */
export function SeletorLocal({ cat, valor, onChange, compacto, onEditarCatalogo }) {
  const dl = useId();
  const micro = acharMicro(cat, valor.micro);
  const regiaoId = valor.regiao || micro?.regiaoId || cat.regioes[0]?.id;
  const regiao = cat.regioes.find((r) => r.id === regiaoId) || cat.regioes[0];
  const condos = micro ? micro.condos || [] : todasMicros(cat).filter((x) => x.regiaoId === regiaoId).flatMap((x) => x.condos || []);
  const sug = !valor.micro && valor.edificio ? sugerirMicro(cat, valor.edificio) : null;

  const setCond = (v) => {
    const patch = { edificio: v };
    if (!valor.micro) {
      const s = sugerirMicro(cat, v);
      if (s) { patch.micro = s; patch.regiao = acharMicro(cat, s)?.regiaoId; }
    }
    onChange(patch);
  };

  return (
    <div className={cx('grid gap-3', compacto ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2')}>
      <Field label="Região" className="col-span-full">
        <Segmented small value={regiaoId} onChange={(v) => onChange({ regiao: v, micro: '' })} options={cat.regioes.map((r) => ({ id: r.id, label: r.nome }))} />
      </Field>
      <div className="col-span-full flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] font-medium text-slate-600">Microrregião</span>
          {onEditarCatalogo && <button type="button" onClick={onEditarCatalogo} className="text-acc text-[12.5px] font-medium flex items-center gap-1 h-7"><Settings2 className="w-3.5 h-3.5" />Editar catálogo</button>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(regiao?.micros || []).map((mi) => {
            const on = valor.micro === mi.id;
            return (
              <button key={mi.id} type="button" onClick={() => onChange({ micro: on ? '' : mi.id, regiao: regiao.id })} title={mi.desc || ''}
                className={cx('px-3 h-10 rounded-lg border text-[13.5px] text-left', on ? 'bg-ink text-white border-ink' : 'bg-white border-line text-slate-700 active:bg-slate-100')}>
                {mi.nome}
              </button>
            );
          })}
        </div>
        {micro?.desc && <span className="text-[11.5px] text-slate-500">{micro.desc}</span>}
        {sug && <button type="button" className="self-start text-[12.5px] text-acc underline" onClick={() => onChange({ micro: sug, regiao: acharMicro(cat, sug)?.regiaoId })}>Sugestão pelo condomínio: {acharMicro(cat, sug)?.nome}</button>}
      </div>
      <Field label="Condomínio / Edifício" className="col-span-full" hint={condos.length ? `${condos.length} condomínio(s) no catálogo desta ${micro ? 'microrregião' : 'região'} — digite para ver ou escreva um novo` : 'Digite o nome do condomínio'}>
        <input list={dl} className="w-full h-11 px-3 rounded-lg border border-line bg-white text-[16px] outline-none focus:border-acc focus:ring-2 focus:ring-acc/20" value={valor.edificio || ''} onChange={(e) => setCond(e.target.value)} autoComplete="off" />
      </Field>
      <datalist id={dl}>{condos.map((c) => <option key={c} value={c} />)}</datalist>
      <Field label="Prédio / Bloco"><Input value={valor.bloco} onChange={(v) => onChange({ bloco: v })} placeholder="Ex.: Bloco 2 / Ed. Nice" /></Field>
      <Field label="Coluna"><Input value={valor.coluna} onChange={(v) => onChange({ coluna: v })} placeholder="Ex.: 01" /></Field>
    </div>
  );
}

/** Editor do catálogo de microrregiões e condomínios. */
export function CatalogoModal({ open, onClose, cat, setCat, contarUso }) {
  const [reg, setReg] = useState(cat.regioes[0]?.id);
  const [novoMicro, setNovoMicro] = useState('');
  const [novoCond, setNovoCond] = useState({});
  const [aberto, setAberto] = useState(null);
  const [confRestaurar, setConfRestaurar] = useState(false);
  const R = cat.regioes.find((r) => r.id === reg) || cat.regioes[0];
  const upReg = (fn) => setCat({ ...cat, regioes: cat.regioes.map((r) => (r.id === R.id ? fn(r) : r)) });
  const upMicro = (id, fn) => upReg((r) => ({ ...r, micros: r.micros.map((mi) => (mi.id === id ? fn(mi) : mi)) }));

  const addMicro = () => {
    const nome = novoMicro.trim();
    if (!nome) return;
    let id = slug(nome);
    while (todasMicros(cat).some((x) => x.id === id)) id += '-2';
    upReg((r) => ({ ...r, micros: [...r.micros, { id, nome, desc: '', condos: [] }] }));
    setNovoMicro('');
    setAberto(id);
  };
  const addCond = (mid) => {
    const nome = (novoCond[mid] || '').trim();
    if (!nome) return;
    upMicro(mid, (mi) => ({ ...mi, condos: mi.condos.some((c) => c.toLowerCase() === nome.toLowerCase()) ? mi.condos : [...mi.condos, nome].sort((a, b) => a.localeCompare(b, 'pt-BR')) }));
    setNovoCond({ ...novoCond, [mid]: '' });
  };

  return (
    <Modal open={open} onClose={onClose} title="Microrregiões e condomínios" wide
      footer={<><Button small icon={RotateCcw} variant="danger" onClick={() => { if (!confRestaurar) { setConfRestaurar(true); setTimeout(() => setConfRestaurar(false), 4000); return; } setCat(JSON.parse(JSON.stringify(CATALOGO_PADRAO))); setConfRestaurar(false); }}>{confRestaurar ? 'Toque de novo: apaga suas edições' : 'Restaurar catálogo inicial'}</Button><Button variant="primary" onClick={onClose}>Concluir</Button></>}>
      <p className="text-[12.5px] text-slate-600 mb-3">Catálogo inicial sugerido a partir de agrupamentos de mercado — <b>confira e ajuste</b> com a realidade da J. Tavares. Não são divisões oficiais da Prefeitura.</p>
      <Segmented small value={R.id} onChange={setReg} options={cat.regioes.map((r) => ({ id: r.id, label: r.nome }))} />
      <div className="flex flex-col gap-2 mt-3">
        {R.micros.map((mi) => {
          const uso = contarUso ? contarUso(mi.id) : 0;
          const open2 = aberto === mi.id;
          return (
            <div key={mi.id} className="border border-line rounded-lg">
              <button type="button" className="w-full flex items-center gap-2 px-3 py-2.5 text-left" onClick={() => setAberto(open2 ? null : mi.id)}>
                <MapPinned className="w-4 h-4 text-acc shrink-0" />
                <span className="flex-1 text-[14px] font-medium">{mi.nome}</span>
                <Badge cor="cinza">{mi.condos.length} cond.</Badge>
                {uso > 0 && <Badge cor="azul">{uso} em uso</Badge>}
              </button>
              {open2 && (
                <div className="px-3 pb-3 flex flex-col gap-2 border-t border-line pt-2">
                  <Field label="Nome"><Input value={mi.nome} onChange={(v) => upMicro(mi.id, (x) => ({ ...x, nome: v }))} /></Field>
                  <Field label="Descrição / limites"><Input value={mi.desc} onChange={(v) => upMicro(mi.id, (x) => ({ ...x, desc: v }))} placeholder="Ruas, referências" /></Field>
                  <div className="text-[12.5px] font-medium text-slate-600 mt-1">Condomínios</div>
                  <div className="flex flex-wrap gap-1.5">
                    {mi.condos.length === 0 && <span className="text-[12.5px] text-slate-400">Nenhum ainda.</span>}
                    {mi.condos.map((c) => (
                      <span key={c} className="inline-flex items-center gap-1 pl-2.5 pr-1 h-8 rounded-full bg-slate-100 text-[13px]">
                        <Building2 className="w-3.5 h-3.5 text-slate-500" />{c}
                        <button type="button" aria-label={`Remover ${c}`} className="w-6 h-6 flex items-center justify-center rounded-full active:bg-slate-200" onClick={() => upMicro(mi.id, (x) => ({ ...x, condos: x.condos.filter((y) => y !== c) }))}>×</button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input value={novoCond[mi.id] || ''} onChange={(v) => setNovoCond({ ...novoCond, [mi.id]: v })} placeholder="Novo condomínio" onKeyDown={(e) => e.key === 'Enter' && addCond(mi.id)} />
                    <Button icon={Plus} onClick={() => addCond(mi.id)} aria-label="Adicionar condomínio" />
                  </div>
                  <Button small variant="danger" icon={Trash2} className="self-start mt-1" disabled={uso > 0} onClick={() => upReg((r) => ({ ...r, micros: r.micros.filter((x) => x.id !== mi.id) }))}>
                    {uso > 0 ? 'Em uso — não pode excluir' : 'Excluir microrregião'}
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex gap-2 mt-3">
        <Input value={novoMicro} onChange={setNovoMicro} placeholder={`Nova microrregião em ${R.nome}`} onKeyDown={(e) => e.key === 'Enter' && addMicro()} />
        <Button icon={Plus} variant="primary" onClick={addMicro}>Adicionar</Button>
      </div>
    </Modal>
  );
}
