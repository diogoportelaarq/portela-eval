import React, { useRef, useState } from 'react';
import { Camera, Images, ArrowUp, ArrowDown, Trash2, Loader2, ImageOff } from 'lucide-react';
import { Card, Button, Select, Input } from '../components/ui.jsx';
import { CATEGORIAS_FOTO } from '../lib/constants.js';
import { comprimirImagem } from '../lib/image.js';
import { uid } from '../lib/exemplos.js';
import { legendaDoArquivo, categoriaDoTexto } from '../lib/fotoNome.js';

export default function Step3({ state, set, addFotos, delFoto, avisar, setConfirmar }) {
  const camRef = useRef();
  const galRef = useRef();
  const [proc, setProc] = useState(null);
  const [catPadrao, setCatPadrao] = useState('auto');

  const processar = async (files) => {
    const lista = [...(files || [])].filter((f) => f.type.startsWith('image/') || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
    if (!lista.length) return;
    const novas = [];
    let falhas = 0;
    for (let i = 0; i < lista.length; i++) {
      setProc({ i: i + 1, n: lista.length });
      try {
        const r = await comprimirImagem(lista[i]);
        const legenda = legendaDoArquivo(lista[i].name);
        const categoria = catPadrao === 'auto' ? categoriaDoTexto(legenda) : catPadrao === 'nenhuma' ? '' : catPadrao;
        novas.push({ id: uid(), data: r.data, w: r.w, h: r.h, bytes: r.bytes, categoria, legenda });
      } catch {
        falhas++;
      }
    }
    if (novas.length) await addFotos(novas);
    setProc(null);
    avisar(falhas ? `${novas.length} foto(s) adicionada(s); ${falhas} não puderam ser lidas.` : `${novas.length} foto(s) adicionada(s) e comprimida(s).`, falhas ? 'aviso' : 'ok');
  };

  const upd = (id, k, v) => set((s) => ({ ...s, fotos: s.fotos.map((f) => (f.id === id ? { ...f, [k]: v } : f)) }));
  const mover = (i, d) => set((s) => {
    const a = [...s.fotos];
    const j = i + d;
    if (j < 0 || j >= a.length) return s;
    [a[i], a[j]] = [a[j], a[i]];
    return { ...s, fotos: a };
  });
  const mb = state.fotos.reduce((s, f) => s + (f.bytes || 0), 0) / 1048576;

  return (
    <div className="flex flex-col gap-3">
      <Card title="Capturar fotos de campo" icon={Camera} sub="As imagens são reduzidas para no máx. 1600 px (JPEG 75%) antes de salvar no aparelho.">
        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary" icon={Camera} className="h-14" onClick={() => camRef.current?.click()} disabled={!!proc}>Câmera</Button>
          <Button icon={Images} className="h-14" onClick={() => galRef.current?.click()} disabled={!!proc}>Galeria</Button>
        </div>
        <input ref={camRef} type="file" accept="image/*" capture="environment" multiple className="hidden" onChange={(e) => { processar(e.target.files); e.target.value = ''; }} />
        <input ref={galRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { processar(e.target.files); e.target.value = ''; }} />
        <div className="mt-3 flex flex-col gap-1">
          <span className="text-[12.5px] font-medium text-slate-600">Categoria aplicada às próximas fotos</span>
          <Select value={catPadrao} onChange={setCatPadrao} options={[{ id: 'auto', label: 'Automática, pelo nome do arquivo' }, { id: 'nenhuma', label: 'Sem categoria (só número e legenda)' }, ...CATEGORIAS_FOTO.map((c) => ({ id: c, label: c }))]} />
          <span className="text-[12px] text-slate-500">No modo automático, o nome do arquivo vira a legenda (ex.: "09 - Cozinha - ilha.jpg" vira "Cozinha - ilha", categoria Cozinha). Nomes de câmera como IMG_1234 ficam sem legenda.</span>
        </div>
        <div className="mt-3 flex flex-col gap-1">
          <span className="text-[12.5px] font-medium text-slate-600">Autoria das fotos</span>
          <Input value={state.imovel.fotosAutoria || ''} onChange={(v) => set((s) => ({ ...s, imovel: { ...s.imovel, fotosAutoria: v } }))} placeholder="Em branco = fotos tiradas na vistoria. Ex.: fotos cedidas pelo proprietário" />
        </div>
        {proc && (
          <div className="mt-3 flex items-center gap-2 text-[13.5px] text-acc"><Loader2 className="w-4 h-4 animate-spin" />Processando foto {proc.i} de {proc.n}…</div>
        )}
        <p className="text-[12px] text-slate-500 mt-3 tabnum">{state.fotos.length} foto(s) · {mb.toFixed(1)} MB armazenados</p>
        {state.fotos.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            <Button small onClick={() => set((s) => ({ ...s, fotos: s.fotos.map((f) => ({ ...f, categoria: categoriaDoTexto(f.legenda) })) }))}>Recategorizar pelas legendas</Button>
            <Button small onClick={() => set((s) => ({ ...s, fotos: s.fotos.map((f) => ({ ...f, categoria: '' })) }))}>Deixar só número e legenda</Button>
          </div>
        )}
      </Card>

      {state.fotos.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-line bg-white/60 py-12 text-center text-slate-500">
          <ImageOff className="w-8 h-8 mx-auto mb-2 opacity-60" />
          <p className="text-[14px]">Nenhuma foto ainda.</p>
          <p className="text-[12.5px]">Fachada, salas, varanda/vista, cozinha, quartos, banheiros e detalhes técnicos.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {state.fotos.map((f, i) => (
            <div key={f.id} className="bg-white border border-line rounded-xl overflow-hidden">
              <div className="relative bg-slate-100">
                <img src={f.data} alt={f.legenda || f.categoria} className="w-full aspect-[4/3] object-cover" loading="lazy" />
                <span className="absolute top-2 left-2 bg-ink/85 text-white font-mono text-[12px] px-2 py-0.5 rounded">Foto {String(i + 1).padStart(2, '0')}</span>
              </div>
              <div className="p-3 flex flex-col gap-2">
                <Select value={f.categoria} onChange={(v) => upd(f.id, 'categoria', v)} options={CATEGORIAS_FOTO} placeholder="Sem categoria" aria-label="Categoria do ambiente" />
                <Input value={f.legenda} onChange={(v) => upd(f.id, 'legenda', v)} placeholder="Legenda técnica (ex.: Vista livre orientação Sudeste)" aria-label="Legenda técnica" />
                <div className="flex gap-2">
                  <Button small icon={ArrowUp} aria-label="Mover para cima" disabled={i === 0} onClick={() => mover(i, -1)} className="flex-1" />
                  <Button small icon={ArrowDown} aria-label="Mover para baixo" disabled={i === state.fotos.length - 1} onClick={() => mover(i, 1)} className="flex-1" />
                  <Button small variant="danger" icon={Trash2} className="flex-1"
                    onClick={() => setConfirmar({ titulo: `Excluir Foto ${String(i + 1).padStart(2, '0')}?`, texto: 'A foto será removida da vistoria e do laudo.', rotulo: 'Excluir', variant: 'danger', acao: () => { delFoto(f.id); setConfirmar(null); } })}>Excluir</Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
