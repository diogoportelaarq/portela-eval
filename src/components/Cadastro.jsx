import React, { useMemo, useState } from 'react';
import { FolderOpen, FileText, Trash2, Search, History, Building2, Cloud, CloudOff, RefreshCw, AlertTriangle, LogIn } from 'lucide-react';
import { Modal, Button, Input, Field, Segmented, TextArea, cx } from './ui.jsx';
import { TIPOS_REVISAO, dataHora, buscar } from '../lib/cadastro.js';
import { fmt2, num } from '../lib/calc.js';

function Linha({ r, onAbrir, onExcluir, atual, onConflito }) {
  return (
    <div className={cx('rounded-xl border p-3', atual ? 'border-acc bg-acc-soft' : 'border-line bg-white')}>
      <div className="flex items-start gap-2">
        <Building2 className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-[14px] leading-snug">{r.edificio || 'Sem condomínio'}{r.bloco ? ` · ${r.bloco}` : ''}{r.unidade ? ` · ${r.unidade}` : ''}</div>
          <div className="text-[12.5px] text-slate-600">{r.endereco || 'Endereço não informado'}{r.bairro ? ` — ${r.bairro}` : ''}</div>
          <div className="text-[12px] text-slate-500">{r.tipologia}{num(r.area) ? ` · ${fmt2(num(r.area))} m²` : ''}</div>
          <div className="text-[11.5px] text-slate-500 mt-0.5">Lançado em {dataHora(r.criadoEm)}{r.nRev > 1 ? ` · ${r.ultimoTipo} em ${dataHora(r.atualizadoEm)} · ${r.nRev} registros no histórico` : ''}{r.atualizadoPor ? ` · por ${r.atualizadoPor}` : ''}</div>
          <div className="flex flex-wrap gap-1 mt-1">
            {r.conflito ? <span className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded bg-red-100 text-red-800"><AlertTriangle className="w-3 h-3" />Conflito com a nuvem</span>
              : r.pendente ? <span className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-900"><CloudOff className="w-3 h-3" />Pendente de envio</span>
              : r.naNuvem ? <span className="inline-flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800"><Cloud className="w-3 h-3" />Na nuvem</span> : null}
            {r.naNuvem && !r.local && <span className="text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">Baixa ao abrir</span>}
          </div>
        </div>
      </div>
      <div className="flex gap-2 mt-2">
        <Button small variant="primary" icon={FileText} onClick={() => onAbrir(r.id, 5)}>Gerar PDF</Button>
        {atual ? <span className="text-[12.5px] text-acc font-medium self-center">Aberto agora</span> : <Button small icon={FolderOpen} onClick={() => onAbrir(r.id, 1)}>Editar</Button>}
        {r.conflito && onConflito && <Button small variant="warn" icon={AlertTriangle} onClick={() => onConflito(r)}>Resolver</Button>}
        {onExcluir && !atual && <Button small variant="danger" icon={Trash2} onClick={() => onExcluir(r)}>Excluir</Button>}
      </div>
    </div>
  );
}

/** Sugestões no campo de endereço: imóveis já cadastrados no mesmo endereço/condomínio. */
export function SugestoesEndereco({ cadastro, termo, atualId, onAbrir }) {
  const achados = useMemo(() => buscar(cadastro, termo, atualId), [cadastro, termo, atualId]);
  if (!achados.length) {
    if (!cadastro.length && String(termo || '').trim().length >= 3) return <div className="sm:col-span-2 text-[12px] text-slate-500">O cadastro deste aparelho está vazio. Para ver imóveis já lançados, importe o backup (menu → Restaurar backup…) ou entre na nuvem.</div>;
    return null;
  }
  return (
    <div className="sm:col-span-2 rounded-xl border border-acc/40 bg-acc-soft/60 p-2.5">
      <div className="text-[12.5px] font-medium text-acc mb-2">{achados.length} imóvel(is) já cadastrado(s) neste endereço</div>
      <div className="flex flex-col gap-2">{achados.slice(0, 8).map((r) => <Linha key={r.id} r={r} onAbrir={onAbrir} />)}</div>
    </div>
  );
}

export function CadastroModal({ open, onClose, cadastro, atualId, onAbrir, onExcluir, nuvem, onSincronizar, onEntrar, onConflito }) {
  const [q, setQ] = useState('');
  const lista = useMemo(() => {
    const base = q.trim().length >= 3 ? buscar(cadastro, q) : cadastro;
    return [...base].sort((a, b) => String(b.atualizadoEm).localeCompare(String(a.atualizadoEm)));
  }, [cadastro, q]);
  return (
    <Modal open={open} onClose={onClose} title={`Cadastro de imóveis (${cadastro.length})`} wide>
      {nuvem?.configurada && (
        <div className={cx('rounded-lg border p-2.5 mb-3 flex items-center gap-2 text-[12.5px]', nuvem.sessao ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50')}>
          <Cloud className="w-4 h-4 shrink-0" />
          <div className="flex-1">{nuvem.sessao ? (nuvem.estado === 'erro' ? `Erro na nuvem: ${nuvem.erro}` : nuvem.estado === 'sincronizando' ? 'Sincronizando…' : `Conectado como ${nuvem.sessao.user?.email}. ${cadastro.filter((c) => c.pendente).length} pendente(s).`) : 'Fora da nuvem: o cadastro mostra só o que está neste aparelho.'}</div>
          {nuvem.sessao ? <Button small icon={RefreshCw} onClick={onSincronizar}>Sincronizar</Button> : <Button small variant="primary" icon={LogIn} onClick={onEntrar}>Entrar</Button>}
        </div>
      )}
      <Field label="Buscar por endereço ou condomínio"><Input value={q} onChange={setQ} placeholder="Ex.: Danton Jobim, Península…" /></Field>
      <div className="flex flex-col gap-2 mt-3">
        {lista.length === 0 && <p className="text-center text-[13.5px] text-slate-500 py-6">{cadastro.length ? 'Nada encontrado.' : 'Nenhum imóvel lançado ainda. Use “Lançar no cadastro” na Etapa 5.'}</p>}
        {lista.map((r) => <Linha key={r.id} r={r} atual={r.id === atualId} onAbrir={onAbrir} onExcluir={onExcluir} onConflito={onConflito} />)}
      </div>
    </Modal>
  );
}

export function LancarModal({ open, onClose, existente, mudancas, onConfirmar }) {
  const [tipo, setTipo] = useState('Atualização');
  const [obs, setObs] = useState('');
  return (
    <Modal open={open} onClose={onClose} title={existente ? 'Lançar revisão no cadastro' : 'Lançar no cadastro'}
      footer={<><Button onClick={onClose}>Cancelar</Button><Button variant="primary" onClick={() => { onConfirmar({ tipo: existente ? tipo : 'Lançamento inicial', obs }); setObs(''); }}>Lançar e limpar formulário</Button></>}>
      {existente ? (
        <div className="flex flex-col gap-3">
          <Field label="Tipo de registro"><Segmented value={tipo} onChange={setTipo} options={TIPOS_REVISAO} small /></Field>
          <div>
            <div className="text-[12.5px] font-medium text-slate-600 mb-1 flex items-center gap-1.5"><History className="w-4 h-4" />Mudanças detectadas desde o último lançamento</div>
            {mudancas.length ? <ul className="text-[12.5px] text-slate-700 list-disc pl-5 max-h-48 overflow-y-auto">{mudancas.map((m, i) => <li key={i}>{m}</li>)}</ul> : <p className="text-[12.5px] text-slate-500">Nenhuma mudança detectada nos dados.</p>}
          </div>
          <Field label="Observação (motivo)" hint="Aparece no histórico do laudo"><TextArea rows={3} value={obs} onChange={setObs} placeholder="Ex.: área corrigida conforme matrícula; novo valor pedido pelo proprietário…" /></Field>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[13.5px] text-slate-700">O imóvel vai para o cadastro do aparelho, com fotos e amostras, e o formulário é limpo para a próxima vistoria. Para editar depois, digite o endereço na Etapa 1 ou abra pelo menu ⋮ → Cadastro de imóveis.</p>
          <Field label="Observação (opcional)"><TextArea rows={2} value={obs} onChange={setObs} /></Field>
        </div>
      )}
      <p className="text-[12px] text-slate-500 mt-3">Gere o PDF antes de lançar se precisar dele agora. O laudo do imóvel reaberto mostra o histórico completo.</p>
    </Modal>
  );
}

export function LoginModal({ open, onClose, onEntrar }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const ir = async () => {
    setErro(''); setOcupado(true);
    try { await onEntrar(email, senha); setSenha(''); } catch (e) { setErro(/invalid/i.test(e.message || '') ? 'E-mail ou senha incorretos.' : (e.message || 'Falha ao entrar.')); }
    setOcupado(false);
  };
  return (
    <Modal open={open} onClose={onClose} title="Entrar na nuvem"
      footer={<><Button onClick={onClose}>Cancelar</Button><Button variant="primary" icon={LogIn} onClick={ir} disabled={ocupado || !email || !senha}>{ocupado ? 'Entrando…' : 'Entrar'}</Button></>}>
      <div className="flex flex-col gap-3">
        <p className="text-[13px] text-slate-600">Use o e-mail e a senha criados no Supabase da equipe. O cadastro passa a ser o mesmo em todos os aparelhos conectados.</p>
        <Field label="E-mail"><Input type="email" value={email} onChange={setEmail} autoComplete="username" /></Field>
        <Field label="Senha"><Input type="password" value={senha} onChange={setSenha} autoComplete="current-password" /></Field>
        {erro && <p className="text-[13px] text-red-700">{erro}</p>}
      </div>
    </Modal>
  );
}
