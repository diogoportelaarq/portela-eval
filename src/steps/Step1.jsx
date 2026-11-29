import React, { useState } from 'react';
import { SeletorLocal, CatalogoModal } from '../components/Localizacao.jsx';
import { SugestoesEndereco } from '../components/Cadastro.jsx';
import { FileSignature, MapPin, Ruler, Sun, Wrench, Wallet, Info } from 'lucide-react';
import { Card, Field, Input, Select, Segmented, Toggle, Stepper, TextArea } from '../components/ui.jsx';
import { FINALIDADES, MODOS, TIPOLOGIAS, TIPOS_VAGA, ORIENTACOES, VISTAS, CHECKLIST, RESPONSAVEL_PADRAO, podeLaudo, modoEfetivo } from '../lib/constants.js';
import { num, money, brl, fmt2, ok } from '../lib/calc.js';

export default function Step1({ state, setIm, set, cadastro = [], abrirRegistro, registroBase }) {
  const im = state.imovel;
  const [catOpen, setCatOpen] = useState(false);
  const contarUso = (id) => (im.micro === id ? 1 : 0) + state.amostras.filter((a) => a.micro === id).length;
  const area = num(im.areaPrivativa), cond = money(im.condominio), iptu = money(im.iptu);
  return (
    <div className="flex flex-col gap-3">
      {state.demo && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] text-amber-900 flex gap-2">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>Área, andar, vagas, vista e orientação estão com <b>valores de demonstração</b> para o cálculo de exemplo funcionar. Substitua pelos dados vistoriados.
            <button type="button" className="underline ml-1 font-medium" onClick={() => set((s) => ({ ...s, demo: false }))}>Ok, entendi</button></span>
        </div>
      )}

      <Card title="Dados administrativos" icon={FileSignature}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Solicitante / Proprietário" className="sm:col-span-2"><Input value={im.solicitante} onChange={(v) => setIm('solicitante', v)} placeholder="Nome do solicitante" /></Field>
          <Field label="Finalidade" className="sm:col-span-2"><Segmented value={im.finalidade} onChange={(v) => setIm('finalidade', v)} options={FINALIDADES} small /></Field>
          <Field label="Data da vistoria"><Input type="date" value={im.dataVistoria} onChange={(v) => setIm('dataVistoria', v)} /></Field>
          <Field label="Elaborado por (vistoria e análise)" className="sm:col-span-2" hint="Descreva só a formação e o cargo que você tem hoje."><Input value={im.responsavel} onChange={(v) => setIm('responsavel', v)} placeholder={RESPONSAVEL_PADRAO} /></Field>
          <Field label="Responsável técnico habilitado" hint="Quem assina o laudo, se houver"><Input value={im.habilitado || ''} onChange={(v) => setIm('habilitado', v)} placeholder="Nome do arquiteto, engenheiro ou corretor avaliador" /></Field>
          <Field label="Registro do responsável" hint="CAU, CREA ou CRECI/CNAI"><Input value={im.registro} onChange={(v) => setIm('registro', v)} placeholder="CAU A000000-0" /></Field>
          <Field label="RRT / ART nº" hint="Opcional"><Input value={im.rrt} onChange={(v) => setIm('rrt', v)} /></Field>
          <Field label="Modo de emissão" className="sm:col-span-2" hint={podeLaudo(im) ? undefined : 'O laudo só fica disponível com responsável técnico habilitado e registro preenchidos. Sem isso, o documento sai como estudo mercadológico.'}>
            <Segmented value={modoEfetivo(im)} onChange={(v) => setIm('modo', v)} options={[{ id: 'dossie', label: MODOS.dossie }, ...(podeLaudo(im) ? [{ id: 'laudo', label: MODOS.laudo }] : [])]} />
          </Field>
        </div>
      </Card>

      <CatalogoModal open={catOpen} onClose={() => setCatOpen(false)} cat={state.catalogo} setCat={(c) => set((s) => ({ ...s, catalogo: c }))} contarUso={contarUso} />
      <Card title="Localização e registro" icon={MapPin} sub="Região → microrregião → condomínio → prédio → coluna">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2"><SeletorLocal cat={state.catalogo} valor={im} onChange={(patch) => set((s) => ({ ...s, imovel: { ...s.imovel, ...patch } }))} onEditarCatalogo={() => setCatOpen(true)} /></div>
          <Field label="Endereço completo" className="sm:col-span-2" hint={cadastro.length ? 'Digite para ver imóveis já cadastrados neste endereço' : undefined}><Input value={im.endereco} onChange={(v) => setIm('endereco', v)} placeholder="Av./Rua, nº" /></Field>
          <SugestoesEndereco cadastro={cadastro} termo={im.endereco} atualId={registroBase ? state.id : null} onAbrir={abrirRegistro} />
          <Field label="Bairro"><Input value={im.bairro} onChange={(v) => setIm('bairro', v)} /></Field>
          <Field label="Cidade / UF"><Input value={im.cidade} onChange={(v) => setIm('cidade', v)} /></Field>
          <Field label="Andar"><Input numeric value={im.andar} onChange={(v) => setIm('andar', v)} /></Field>
          <Field label="Unidade"><Input value={im.unidade} onChange={(v) => setIm('unidade', v)} placeholder="Ex.: 801" /></Field>
          <Field label="Inscrição IPTU / Matrícula RGI (opcional)" className="sm:col-span-2"><Input value={im.iptuRgi} onChange={(v) => setIm('iptuRgi', v)} /></Field>
        </div>
      </Card>

      <Card title="Características físicas e construtivas" icon={Ruler}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Tipologia do imóvel" className="col-span-2"><Segmented value={im.tipologia} onChange={(v) => setIm('tipologia', v)} options={TIPOLOGIAS} small /></Field>
          <Field label="Área privativa real/escriturada (m²)" preview={ok(area) ? `${fmt2(area)} m²` : null}><Input numeric value={im.areaPrivativa} onChange={(v) => setIm('areaPrivativa', v)} /></Field>
          <Field label="Área total (m²)"><Input numeric value={im.areaTotal} onChange={(v) => setIm('areaTotal', v)} /></Field>
          <Field label="Idade aparente do edifício (anos)" className="col-span-2 sm:col-span-1"><Stepper value={im.idade} onChange={(v) => setIm('idade', v)} max={150} /></Field>
          <Field label="Quartos"><Stepper value={im.quartos} onChange={(v) => setIm('quartos', v)} max={20} /></Field>
          <Field label="Suítes"><Stepper value={im.suites} onChange={(v) => setIm('suites', v)} max={20} /></Field>
          <Field label="Banheiros"><Stepper value={im.banheiros} onChange={(v) => setIm('banheiros', v)} max={20} /></Field>
          <Field label="Dependência completa"><Segmented value={im.dependencia} onChange={(v) => setIm('dependencia', v)} options={[{ id: 'sim', label: 'Sim' }, { id: 'nao', label: 'Não' }]} small /></Field>
          <Field label="Vagas de garagem"><Stepper value={im.vagas} onChange={(v) => setIm('vagas', v)} max={20} /></Field>
          <Field label="Tipo de vaga" className="col-span-2"><Segmented value={im.tipoVaga} onChange={(v) => setIm('tipoVaga', v)} options={TIPOS_VAGA} small /></Field>
        </div>
      </Card>

      <Card title="Diagnóstico bioclimático e implantação" icon={Sun} sub="Leitura arquitetônica — entra no fator andar/vista/insolação">
        <div className="flex flex-col gap-4">
          <Field label="Orientação solar predominante">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {ORIENTACOES.map((o) => <OptCard key={o.id} on={im.orientacao === o.id} onClick={() => setIm('orientacao', o.id)} titulo={o.label} />)}
            </div>
          </Field>
          <Field label="Vista predominante">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {VISTAS.map((o) => <OptCard key={o.id} on={im.vista === o.id} onClick={() => setIm('vista', o.id)} titulo={o.label} />)}
            </div>
          </Field>
        </div>
      </Card>

      <Card title="Checklist técnico rápido" icon={Wrench}>
        <div className="flex flex-col gap-2">
          {CHECKLIST.map((c) => (
            <Toggle key={c.id} label={c.label} on={im.checklist?.[c.id]} onChange={(v) => setIm('checklist', { ...im.checklist, [c.id]: v })} />
          ))}
          <Field label="Observações da vistoria" className="mt-2"><TextArea value={im.obsVistoria} onChange={(v) => setIm('obsVistoria', v)} placeholder="Patologias, intervenções necessárias, pontos de atenção…" /></Field>
        </div>
      </Card>

      <Card title="Custos fixos mensais" icon={Wallet}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Condomínio (R$/mês)" preview={ok(cond) ? brl(cond) : null}><Input numeric value={im.condominio} onChange={(v) => setIm('condominio', v)} /></Field>
          <Field label="IPTU (R$/mês)" hint="Total anual ÷ 12" preview={ok(iptu) ? brl(iptu) : null}><Input numeric value={im.iptu} onChange={(v) => setIm('iptu', v)} /></Field>
          <Field label="IPTU cota única (R$/ano)" hint="Valor à vista com desconto" preview={ok(money(im.iptuCotaUnica)) ? `${brl(money(im.iptuCotaUnica))} · ${brl(money(im.iptuCotaUnica) / 12)}/mês` : null}><Input numeric value={im.iptuCotaUnica || ''} onChange={(v) => setIm('iptuCotaUnica', v)} /></Field>
        </div>
        {ok(cond) && (
          <p className="mt-3 text-[13px] text-slate-600 tabnum">Custo fixo total: <b>{brl((cond || 0) + (ok(iptu) ? iptu : 0))}/mês</b>{ok(area) && area > 0 ? ` · ${brl(((cond || 0) + (ok(iptu) ? iptu : 0)) / area)}/m²` : ''}</p>
        )}
      </Card>
    </div>
  );
}

function OptCard({ on, onClick, titulo }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`text-left rounded-lg border px-3 py-2.5 min-h-[48px] text-[14px] leading-snug transition-colors ${on ? 'border-ink bg-ink text-white' : 'border-line bg-white active:bg-slate-100'}`}>
      {titulo}
    </button>
  );
}
