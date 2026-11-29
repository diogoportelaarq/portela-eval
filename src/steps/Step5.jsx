import React, { useRef, useState } from 'react';
import { Archive, Printer, MessageCircle, RotateCcw, FileDown, Loader2, Copy, ChevronDown, AlertTriangle, ExternalLink } from 'lucide-react';
import Laudo, { codigoDoc, ressalvas } from '../components/Laudo.jsx';
import ParecerLocacao from '../components/ParecerLocacao.jsx';
import EstudoProprietario, { ESTRATEGIA_PADRAO } from '../components/EstudoProprietario.jsx';
import Anuncio from '../components/Anuncio.jsx';
import { auditarFontes } from '../components/FichasAmostras.jsx';
import { Card, Button, Field, TextArea, Modal, Segmented, cx } from '../components/ui.jsx';
import { PADROES, ORIENTACOES, VISTAS, MODOS, modoEfetivo } from '../lib/constants.js';
import { brl, fmt0, fmt2, pct1, num, money, ok, dataBR, calcRentab } from '../lib/calc.js';
import { tentarImprimir, salvarArquivo, copiarTexto, emIframe } from '../lib/platform.js';
import { gerarPDF } from '../lib/pdf.js';
import { dataHora } from '../lib/cadastro.js';
import { nomeMicro } from '../lib/catalogo.js';

export function resumoWhatsApp(state, A) {
  const im = state.imovel;
  const P = PADROES.find((p) => p.n === Number(state.padrao));
  const cond = money(im.condominio), iptu = money(im.iptu);
  const L = [];
  L.push('*PORTELA EVAL — Resumo Técnico*');
  L.push(`_${MODOS[modoEfetivo(im)]}_ · ${codigoDoc(state)}`);
  L.push('');
  L.push(`*Imóvel:* ${im.edificio || '—'}${im.unidade ? `, un. ${im.unidade}` : ''}${im.andar ? `, ${im.andar}º andar` : ''}`);
  L.push(`${im.endereco ? im.endereco + ' — ' : ''}${im.bairro || ''}${im.micro ? ` · Microrregião: ${nomeMicro(state.catalogo, im.micro)}` : ''}${im.bloco ? ` · ${im.bloco}` : ''}${im.coluna ? ` · col. ${im.coluna}` : ''}`);
  L.push(`*Solicitante:* ${im.solicitante || '—'} · *Finalidade:* ${im.finalidade}`);
  L.push(`*Vistoria:* ${dataBR(im.dataVistoria)}`);
  L.push('');
  L.push(`${im.tipologia} · ${fmt2(num(im.areaPrivativa))} m² priv. · ${im.quartos || '—'} qts (${im.suites || 0} suíte) · ${im.vagas || 0} vaga(s) ${im.tipoVaga ? '(' + im.tipoVaga.toLowerCase() + ')' : ''}`);
  L.push(`*Padrão:* ${P ? `${P.n}/5 — ${P.nome}` : '—'}`);
  L.push(`*Sol:* ${ORIENTACOES.find((o) => o.id === im.orientacao)?.label || '—'}`);
  L.push(`*Vista:* ${VISTAS.find((o) => o.id === im.vista)?.label || '—'}`);
  if (ok(cond) || ok(iptu)) L.push(`*Custos:* cond. ${brl(cond)} + IPTU ${brl(iptu)}/mês${ok(money(im.iptuCotaUnica)) ? ` (cota única ${brl(money(im.iptuCotaUnica))}/ano)` : ''}`);
  L.push('');
  L.push(`*Amostra:* ${A.contagem.coletados} coletados · ${A.contagem.aprovados} aprovados · ${A.n} utilizados após saneamento${A.contagem.pendentes ? ` · ${A.contagem.pendentes} pendentes` : ''}`);
  L.push(`*Escopo:* ${A.escopo === 'micro' ? 'só a microrregião' : A.escopo === 'condominio' ? 'só o condomínio' : 'toda a amostra'}${A.microsUsadas.length > 1 ? ` (mistura ${A.microsUsadas.length} microrregiões)` : ''}`);
  L.push(`*Média saneada:* R$ ${fmt0(A.media)}/m² · mediana R$ ${fmt0(A.mediana)}/m² · CV ${pct1(A.cv)}`);
  L.push('');
  L.push(`*VALOR CENTRAL: ${brl(A.res.valorCentral)}*`);
  L.push(`Faixa (±15%): ${brl(A.res.inf)} a ${brl(A.res.sup)}`);
  L.push(`Fundamentação: ${A.fund.label} · Precisão: ${A.precisao.label}`);
  const r = ressalvas(state, A).slice(0, -1);
  if (r.length) {
    L.push('');
    L.push('*Pontos de atenção:*');
    r.forEach((x) => L.push(`• ${x}`));
  }
  L.push('');
  L.push(`— ${im.responsavel}`);
  return L.join('\n');
}

export function resumoLocacao(state, L, A) {
  const im = state.imovel;
  const cond = money(im.condominio), iptu = money(im.iptu), pret = money(im.aluguelPretendido);
  const R = calcRentab(state, A, L);
  const X = [];
  X.push(modoEfetivo(im) === 'laudo' ? '*PORTELA EVAL — Parecer de Locação*' : '*PORTELA EVAL — Estudo de Locação*');
  X.push(`${codigoDoc(state)}-L`);
  X.push('');
  X.push(`*Imóvel:* ${im.edificio || '—'}${im.unidade ? `, un. ${im.unidade}` : ''} · ${im.bairro || ''}`);
  X.push(`${im.tipologia} · ${fmt2(num(im.areaPrivativa))} m²`);
  X.push('');
  X.push(`*Amostra de locação:* ${L.contagem.aprovados} aprovados · ${L.n} utilizados${L.contagem.pendentes ? ` · ${L.contagem.pendentes} pendentes` : ''}`);
  X.push(`*Média saneada:* R$ ${fmt2(L.media)}/m²/mês · CV ${pct1(L.cv)}`);
  X.push('');
  X.push(`*ALUGUEL CENTRAL: ${brl(L.res.valorArredondado)}/mês* (sem cond. e IPTU)`);
  X.push(`Faixa (±15%): ${brl(L.res.inf)} a ${brl(L.res.sup)}`);
  if (ok(cond) || ok(iptu)) X.push(`Custo total p/ inquilino: ${brl((L.res.valorArredondado || 0) + (cond || 0) + (iptu || 0))}/mês`);
  if (ok(pret)) X.push(`Pretensão do proprietário: ${brl(pret)} (${pct1((pret / L.res.valorCentral - 1) * 100)} vs. central)`);
  X.push(`Fundamentação: ${L.fund.label} · Precisão: ${L.precisao.label}`);
  if (R.linhas.length) {
    X.push('');
    X.push(`*Rentabilidade bruta* (ref. ${fmt2(R.mn)}–${fmt2(R.mx)}% a.a.):`);
    R.linhas.forEach((x) => X.push(`• ${x.label}: ${pct1(x.r)} a.a.`));
  }
  X.push('');
  X.push(`— ${im.responsavel}`);
  return X.join('\n');
}

export default function Step5({ state, set, analise: A, analiseLoc: L, avisar, setConfirmar, abrirLancar, registroBase }) {
  const laudoRef = useRef();
  const doc = ['locacao', 'proprietario', 'anuncio'].includes(state.cfg.docAtivo) ? state.cfg.docAtivo : 'venda';
  const setDoc = (v) => set((s) => ({ ...s, cfg: { ...s.cfg, docAtivo: v } }));
  const stateV = { ...state, amostras: A.amostras };
  const [pdf, setPdf] = useState(null);
  const [wa, setWa] = useState(false);
  const [edit, setEdit] = useState(false);
  const texto = doc === 'locacao' ? resumoLocacao(state, L, A) : resumoWhatsApp(stateV, A);
  const im = state.imovel;
  const aud = auditarFontes(doc === 'locacao' ? L.amostras : doc === 'venda' ? A.amostras : state.amostras);
  const bloqueado = aud.exemplos.length > 0;
  const removerExemplos = () => set((s) => ({ ...s, amostras: s.amostras.filter((x) => !(x.exemplo || /exemplo demonstrativo/i.test(x.fonte || ''))) }));

  const nomeDe = (d) => `${d === 'proprietario' ? 'Estudo_Proprietario' : d === 'locacao' ? (modoEfetivo(im) === 'laudo' ? 'Parecer_Locacao' : 'Estudo_Locacao') : modoEfetivo(im) === 'laudo' ? 'Laudo' : 'Estudo_Venda'}_${(im.edificio || 'Imovel').replace(/[^\wÀ-ſ-]+/g, '_').slice(0, 40)}_${(im.dataVistoria || '').replace(/-/g, '')}.pdf`;

  const gerarUm = async (d) => {
    if (!laudoRef.current) return false;
    const blob = await gerarPDF(laudoRef.current, { titulo: `PORTELA EVAL · ${codigoDoc(state)}${d === 'locacao' ? '-L' : d === 'proprietario' ? '-P' : ''} · ${im.edificio || ''}`, onProgress: (i, n) => setPdf({ i, n, d }) });
    const r = await salvarArquivo(nomeDe(d), blob, 'application/pdf');
    if (!r.ok) throw new Error(r.msg || 'Não foi possível salvar o PDF.');
    return true;
  };
  const baixarPDF = async () => {
    setPdf({ i: 0, n: 1 });
    try { await gerarUm(doc); avisar('PDF gerado.', 'ok', 5000); }
    catch (e) { avisar(e.message && !/canvas|memory/i.test(e.message) ? e.message : 'Falha ao gerar o PDF neste aparelho. Tente com menos fotos ou pelo computador.', 'erro', 6000); console.error(e); }
    setPdf(null);
  };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const gerarVendaELocacao = async () => {
    const volta = doc;
    setPdf({ i: 0, n: 1 });
    try {
      for (const d of ['venda', 'locacao']) { setDoc(d); await espera(900); await gerarUm(d); await espera(300); }
      avisar('Dois PDFs gerados: venda e locação.', 'ok', 6000);
    } catch (e) { avisar('Falha ao gerar os PDFs: ' + (e.message || e), 'erro', 6000); console.error(e); }
    setDoc(volta);
    setPdf(null);
  };

  const imprimir = () => {
    if (!tentarImprimir()) baixarPDF();
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="no-print flex flex-col gap-3">
        <Card title="Documento" sub="Venda e locação são emitidas separadamente. O estudo do proprietário e o anúncio saem da mesma avaliação.">
          <Segmented value={doc} onChange={setDoc} options={[{ id: 'venda', label: modoEfetivo(im) === 'laudo' ? 'Laudo de venda' : 'Estudo de venda' }, { id: 'locacao', label: modoEfetivo(im) === 'laudo' ? 'Parecer de locação' : 'Estudo de locação' }, { id: 'proprietario', label: 'Estudo p/ proprietário' }, { id: 'anuncio', label: 'Texto de anúncio' }]} />
        </Card>
        {doc === 'anuncio' && <Anuncio state={state} set={set} analise={A} analiseLoc={L} avisar={avisar} />}
        {doc !== 'anuncio' && <>
        {bloqueado && (
          <div className="rounded-xl border-2 border-red-600 bg-red-50 px-4 py-3 text-[13.5px] text-red-900">
            <div className="font-semibold flex gap-2"><AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />Emissão bloqueada: {aud.exemplos.length} dado(s) de exemplo do aplicativo estão na amostra.</div>
            <p className="mt-1">Esses dados são fictícios e vêm de fábrica para demonstrar o app. Remova-os e use apenas anúncios reais, com link e foto.</p>
            <Button variant="danger" className="mt-2" onClick={removerExemplos}>Remover dados de exemplo</Button>
          </div>
        )}
        {!bloqueado && (aud.semLink.length > 0 || aud.semFoto.length > 0 || aud.semData.length > 0) && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] text-amber-900 flex gap-2"><AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /><span>Rastreabilidade incompleta: {[aud.semLink.length && `${aud.semLink.length} dado(s) sem link`, aud.semFoto.length && `${aud.semFoto.length} sem foto do anúncio`, aud.semData.length && `${aud.semData.length} sem data de acesso`].filter(Boolean).join(', ')}. Complete na Etapa 4 (editar o dado) para que o leitor possa conferir cada fonte.</span></div>
        )}
        <Card>
          <div className="flex flex-col gap-2 pt-3">
            <Button variant="primary" icon={pdf ? Loader2 : Printer} className={cx('h-12', pdf && '[&>svg]:animate-spin')} onClick={imprimir} disabled={!!pdf || bloqueado}>
              {pdf ? `Gerando PDF${pdf.d ? (pdf.d === 'locacao' ? ' de locação' : pdf.d === 'venda' ? ' de venda' : '') : ''}… bloco ${pdf.i} de ${pdf.n}` : (doc === 'locacao' ? 'Imprimir / Salvar locação em PDF' : doc === 'proprietario' ? 'Imprimir / Salvar Estudo do Proprietário em PDF' : 'Imprimir / Salvar venda em PDF')}
            </Button>
            {!emIframe && <Button icon={FileDown} onClick={baixarPDF} disabled={!!pdf || bloqueado}>Baixar PDF direto (sem diálogo de impressão)</Button>}
            {(doc === 'venda' || doc === 'locacao') && <Button icon={FileDown} onClick={gerarVendaELocacao} disabled={!!pdf || auditarFontes(A.amostras).exemplos.length > 0 || auditarFontes(L.amostras).exemplos.length > 0 || !ok(L.res.valorCentral)}>Baixar os dois PDFs: venda e locação</Button>}
            <Button variant="success" icon={MessageCircle} onClick={() => setWa(true)}>Copiar Resumo Técnico para WhatsApp (Gerência)</Button>
            <Button variant="primary" icon={Archive} className="h-12" onClick={abrirLancar}>{registroBase ? 'Lançar revisão no cadastro' : 'Lançar no cadastro e iniciar nova vistoria'}</Button>
            {state.historico?.length > 0 && <p className="text-[12px] text-slate-500">Histórico: {state.historico.length} registro(s), último em {dataHora(state.historico[state.historico.length - 1].em)} ({state.historico[state.historico.length - 1].tipo}).</p>}
            <Button variant="danger" icon={RotateCcw} onClick={() => setConfirmar({ titulo: 'Nova Vistoria / Limpar', texto: 'Para descartar a vistoria em andamento sem lançar no cadastro, use o menu ⋮ → Nova Vistoria / Limpar. Para guardar e começar outra, use “Lançar no cadastro”.', rotulo: 'Entendi', acao: () => setConfirmar(null) })}>Nova Vistoria / Limpar</Button>
            <p className="text-[12px] text-slate-500">{emIframe ? 'Neste visualizador a impressão do navegador é bloqueada; o botão gera o PDF A4 diretamente no aparelho.' : 'No iPhone: Imprimir → gesto de pinça na pré-visualização → Compartilhar → Salvar em Arquivos.'} Salvamento automático contínuo ativo.</p>
          </div>
        </Card>

        {doc !== 'proprietario' && (doc === 'locacao' ? L : A).contagem.pendentes > 0 && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-[13px] text-amber-900 flex gap-2"><AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />{(doc === 'locacao' ? L : A).contagem.pendentes} dado(s) ainda pendentes de conferência não entram no laudo.</div>
        )}

        <Card title="Observações e pressupostos" right={<button type="button" className="text-acc text-[13px] font-medium flex items-center gap-1 h-8" onClick={() => setEdit(!edit)}>{edit ? 'Ocultar' : 'Editar'}<ChevronDown className={cx('w-4 h-4 transition', edit && 'rotate-180')} /></button>}>
          {edit ? (
            <div className="flex flex-col gap-3">
              <Field label="Recomendação do estudo para o proprietário" hint="Em branco, o estudo usa o texto padrão sobre anúncio único e exclusividade."><TextArea rows={5} value={state.conclusao.obsProprietario || ''} onChange={(x) => set((s) => ({ ...s, conclusao: { ...s.conclusao, obsProprietario: x } }))} placeholder={ESTRATEGIA_PADRAO} /></Field>
              <Field label="Observações do parecer de locação"><TextArea rows={3} value={state.conclusao.obsLocacao || ''} onChange={(v) => set((s) => ({ ...s, conclusao: { ...s.conclusao, obsLocacao: v } }))} placeholder="Ex.: mobília incluída, primeira locação, garantias exigidas…" /></Field>
              <Field label="Observações técnicas da avaliação de venda"><TextArea rows={4} value={state.conclusao.observacoes} onChange={(v) => set((s) => ({ ...s, conclusao: { ...s.conclusao, observacoes: v } }))} placeholder="Justificativas, valor adotado dentro do campo de arbítrio, recomendações…" /></Field>
              <Field label="Pressupostos e ressalvas (um por linha)"><TextArea rows={6} value={state.conclusao.pressupostos} onChange={(v) => set((s) => ({ ...s, conclusao: { ...s.conclusao, pressupostos: v } }))} /></Field>
            </div>
          ) : <p className="text-[12.5px] text-slate-500">{state.conclusao.observacoes ? state.conclusao.observacoes.slice(0, 140) + (state.conclusao.observacoes.length > 140 ? '…' : '') : 'Sem observações. Toque em Editar para incluir.'}</p>}
        </Card>
        <div className="text-[12px] font-mono text-slate-500 px-1">PRÉ-VISUALIZAÇÃO DO DOCUMENTO A4</div>
        </>}
      </div>

      {doc !== 'anuncio' && <div className="rounded-xl overflow-hidden border border-line shadow-sm bg-white print:border-0 print:shadow-none print:rounded-none">
        {doc === 'locacao' ? <ParecerLocacao ref={laudoRef} state={state} analise={A} analiseLoc={L} /> : doc === 'proprietario' ? <EstudoProprietario ref={laudoRef} state={state} analise={A} analiseLoc={L} /> : <Laudo ref={laudoRef} state={stateV} analise={A} />}
      </div>}

      <Modal open={wa} onClose={() => setWa(false)} title="Resumo técnico para WhatsApp"
        footer={<>
          <a className="inline-flex items-center gap-2 h-11 px-4 rounded-lg border border-line text-[14.5px] font-medium" href={`https://wa.me/?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-[18px] h-[18px]" />Abrir WhatsApp</a>
          <Button variant="success" icon={Copy} onClick={async () => { const okc = await copiarTexto(texto); avisar(okc ? 'Resumo copiado. Cole no WhatsApp da gerência.' : 'Cópia bloqueada: selecione o texto e copie manualmente.', okc ? 'ok' : 'aviso'); }}>Copiar</Button>
        </>}>
        <textarea readOnly value={texto} className="w-full h-80 font-mono text-[12.5px] p-3 rounded-lg border border-line bg-slate-50" onFocus={(e) => e.target.select()} />
      </Modal>
    </div>
  );
}
