import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Cloud, LogIn, LogOut, FolderOpen, ClipboardList, Layers, Camera, BarChart3, FileText, ChevronLeft, ChevronRight, MoreVertical, Download, Upload, RotateCcw, CheckCircle2, AlertTriangle, CloudOff, Info } from 'lucide-react';
import { CFG_PADRAO, PRESSUPOSTOS_PADRAO, RESPONSAVEL_PADRAO, RESPONSAVEIS_ANTIGOS, APP_VERSION } from './lib/constants.js';
import { analisar } from './lib/calc.js';
import { carregarLS, salvarLS, limparLS, fotoGet, fotoPut, fotoDel, fotosClear, idbDisponivel, lsDisponivel, cadPut, cadDel, cadGet, cadTodos } from './lib/storage.js';
import { resumo, diferencas } from './lib/cadastro.js';
import { baixarCofre, abrirCofre } from './lib/cofre.js';
import { CadastroModal, LancarModal, LoginModal } from './components/Cadastro.jsx';
import { nuvemConfigurada, sessaoAtual, aoMudarSessao, entrar, sair, listarNuvem, enviarRegistro, baixarRegistro, excluirNuvem, Conflito } from './lib/nuvem.js';
import { salvarArquivo } from './lib/platform.js';
import { Modal, Button, cx } from './components/ui.jsx';
import { exemplos, uid } from './lib/exemplos.js';
import { CATALOGO_PADRAO } from './lib/catalogo.js';
import Step1 from './steps/Step1.jsx';
import Step2 from './steps/Step2.jsx';
import Step3 from './steps/Step3.jsx';
import Step4 from './steps/Step4.jsx';
import Step5 from './steps/Step5.jsx';

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function estadoInicial({ demo = true } = {}) {
  return {
    versao: 1,
    id: uid(),
    historico: [],
    imovel: {
      solicitante: '', finalidade: 'Captação', dataVistoria: hoje(), responsavel: RESPONSAVEL_PADRAO, habilitado: '', registro: '', rrt: '', modo: 'dossie',
      regiao: 'barra', micro: demo ? 'peninsula' : '', edificio: '', bloco: '', coluna: '', endereco: '', bairro: 'Barra da Tijuca', cidade: 'Rio de Janeiro/RJ', andar: demo ? '8' : '', unidade: '', iptuRgi: '',
      tipologia: 'Apartamento Tipo', areaPrivativa: demo ? '120' : '', areaTotal: '', idade: '', quartos: demo ? '3' : '', suites: demo ? '1' : '', banheiros: demo ? '2' : '',
      dependencia: 'nao', vagas: demo ? '2' : '', tipoVaga: 'Livres', orientacao: demo ? 'sul' : '', vista: demo ? 'parcial' : '', checklist: {},
      condominio: '', iptu: '', obsVistoria: '',
    },
    padrao: demo ? 3 : null,
    fotos: [],
    amostras: demo ? exemplos() : [],
    catalogo: JSON.parse(JSON.stringify(CATALOGO_PADRAO)),
    cfg: { ...CFG_PADRAO, escopo: 'todos', coefPadrao: { ...CFG_PADRAO.coefPadrao }, coefVista: { ...CFG_PADRAO.coefVista }, coefOrient: { ...CFG_PADRAO.coefOrient } },
    mercado: { desempenho: 'Normal', liquidez: 'Média', obs: '' },
    conclusao: { observacoes: '', pressupostos: PRESSUPOSTOS_PADRAO },
    demo,
  };
}

function mesclar(salvo) {
  const base = estadoInicial({ demo: false });
  if (salvo?.imovel && RESPONSAVEIS_ANTIGOS.includes(String(salvo.imovel.responsavel || '').trim())) salvo = { ...salvo, imovel: { ...salvo.imovel, responsavel: RESPONSAVEL_PADRAO } };
  return {
    ...base, ...salvo,
    imovel: { ...base.imovel, ...(salvo.imovel || {}), checklist: { ...(salvo.imovel?.checklist || {}) } },
    cfg: { ...base.cfg, ...(salvo.cfg || {}), coefPadrao: { ...base.cfg.coefPadrao, ...(salvo.cfg?.coefPadrao || {}) }, coefVista: { ...base.cfg.coefVista, ...(salvo.cfg?.coefVista || {}) }, coefOrient: { ...base.cfg.coefOrient, ...(salvo.cfg?.coefOrient || {}) } },
    mercado: { ...base.mercado, ...(salvo.mercado || {}) },
    conclusao: { ...base.conclusao, ...(salvo.conclusao || {}) },
    amostras: Array.isArray(salvo.amostras) ? salvo.amostras : [],
    catalogo: salvo.catalogo && Array.isArray(salvo.catalogo.regioes) ? salvo.catalogo : base.catalogo,
    fotos: Array.isArray(salvo.fotos) ? salvo.fotos : [],
    id: salvo.id || base.id,
    historico: Array.isArray(salvo.historico) ? salvo.historico : [],
  };
}

const ETAPAS = [
  { n: 1, curto: 'Vistoria', titulo: 'Identificação e Vistoria', icon: ClipboardList },
  { n: 2, curto: 'Padrão', titulo: 'Padrão Construtivo e Conservação', icon: Layers },
  { n: 3, curto: 'Fotos', titulo: 'Relatório Fotográfico', icon: Camera },
  { n: 4, curto: 'Mercado', titulo: 'Pesquisa de Mercado e Homogeneização', icon: BarChart3 },
  { n: 5, curto: 'Laudo', titulo: 'Laudo / Parecer Técnico', icon: FileText },
];

export default function App() {
  const [state, setState] = useState(() => estadoInicial());
  const [carregado, setCarregado] = useState(false);
  const [etapa, setEtapa] = useState(() => {
    try {
      const h = parseInt((location.hash || '').replace('#etapa-', ''), 10);
      return h >= 1 && h <= 5 ? h : 1;
    } catch {
      return 1;
    }
  });
  const [toast, setToast] = useState(null);
  const [menu, setMenu] = useState(false);
  const [confirmar, setConfirmar] = useState(null);
  const [armaz, setArmaz] = useState({ ls: true, idb: true, status: 'ok' });
  const [cadastro, setCadastro] = useState([]); // resumos dos registros lançados
  const [cadOpen, setCadOpen] = useState(false);
  const [lancarOpen, setLancarOpen] = useState(false);
  const [registroBase, setRegistroBase] = useState(null); // versão lançada do imóvel aberto (para comparar)
  const [sessao, setSessao] = useState(null);
  const [loginOpen, setLoginOpen] = useState(false);
  const [nuvem, setNuvem] = useState({ estado: nuvemConfigurada ? 'desconectado' : 'off', erro: null, em: null });
  const sessaoRef = useRef(null);
  sessaoRef.current = sessao;
  const online = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false);

  const recarregarCadastro = useCallback(async () => {
    const locais = await cadTodos();
    const mapa = new Map(locais.map((r) => [r.id, { ...resumo(r), local: true, pendente: !!r._nuvem?.pendente, conflito: r._nuvem?.conflito || null, nuvemEm: r._nuvem?.atualizadoEm || null }]));
    if (sessaoRef.current && online()) {
      try {
        const rows = await listarNuvem();
        for (const n of rows) {
          const l = mapa.get(n.id);
          const base = { id: n.id, endereco: n.endereco || '', edificio: n.edificio || '', unidade: n.unidade || '', bloco: l?.bloco || '', tipologia: n.tipologia || '', area: n.area || '', bairro: n.bairro || '', criadoEm: n.criado_em, atualizadoEm: n.atualizado_em, nRev: n.n_rev, ultimoTipo: n.ultimo_tipo, atualizadoPor: n.atualizado_por };
          if (l && l.pendente) mapa.set(n.id, { ...l, naNuvem: true, nuvemAtual: n.atualizado_em, atualizadoPor: n.atualizado_por });
          else mapa.set(n.id, { ...base, local: !!l, naNuvem: true, nuvemAtual: n.atualizado_em, pendente: false, conflito: null });
        }
        setNuvem((x) => ({ ...x, estado: 'ok', erro: null, em: new Date() }));
      } catch (e) {
        setNuvem((x) => ({ ...x, estado: 'erro', erro: e.message || String(e) }));
      }
    }
    setCadastro([...mapa.values()]);
  }, []);

  const enviarUm = useCallback(async (rec, { forcar = false } = {}) => {
    try {
      const r = await enviarRegistro(rec, rec._nuvem?.atualizadoEm || null, { forcar });
      const ok = { ...rec, _nuvem: { atualizadoEm: r.atualizado_em, por: r.atualizado_por, pendente: false } };
      await cadPut(rec.id, ok);
      return { ok: true, rec: ok };
    } catch (e) {
      if (e instanceof Conflito) {
        await cadPut(rec.id, { ...rec, _nuvem: { ...(rec._nuvem || {}), pendente: true, conflito: { em: e.nuvem.atualizado_em, por: e.nuvem.atualizado_por } } });
        return { conflito: e.nuvem };
      }
      return { erro: e.message || String(e) };
    }
  }, []);

  const sincronizar = useCallback(async ({ silencioso = false } = {}) => {
    if (!sessaoRef.current || !online()) { await recarregarCadastro(); return; }
    setNuvem((x) => ({ ...x, estado: 'sincronizando' }));
    const pend = (await cadTodos()).filter((r) => r._nuvem?.pendente && !r._nuvem?.conflito);
    let enviados = 0, conflitos = 0, erros = 0;
    for (const r of pend) {
      const x = await enviarUm(r);
      if (x.ok) enviados++; else if (x.conflito) conflitos++; else erros++;
    }
    await recarregarCadastro();
    if (!silencioso || enviados || conflitos || erros) {
      if (conflitos) avisar(`${conflitos} imóvel(is) com conflito: abra o Cadastro para resolver.`, 'aviso', 6000);
      else if (erros) avisar(`Falha ao enviar ${erros} registro(s). Eles ficam pendentes e serão reenviados.`, 'aviso', 6000);
      else if (enviados) avisar(`${enviados} registro(s) enviado(s) para a nuvem.`);
      else if (!silencioso) avisar('Cadastro sincronizado.');
    }
  }, [enviarUm, recarregarCadastro]);

  useEffect(() => {
    if (!nuvemConfigurada) return;
    sessaoAtual().then((s) => { setSessao(s); if (s) setNuvem((x) => ({ ...x, estado: 'ok' })); });
    const off = aoMudarSessao((s) => { setSessao(s); setNuvem((x) => ({ ...x, estado: s ? 'ok' : 'desconectado' })); });
    const on = () => sincronizar({ silencioso: true });
    window.addEventListener('online', on);
    return () => { off(); window.removeEventListener('online', on); };
  }, []);
  useEffect(() => { if (sessao) sincronizar({ silencioso: true }); }, [sessao?.user?.id]);
  const toastT = useRef();

  const avisar = useCallback((msg, tipo = 'ok', ms = 3200) => {
    clearTimeout(toastT.current);
    setToast({ msg, tipo });
    toastT.current = setTimeout(() => setToast(null), ms);
  }, []);

  // Carregamento inicial
  useEffect(() => {
    (async () => {
      const ls = lsDisponivel();
      const idb = await idbDisponivel();
      setArmaz((a) => ({ ...a, ls, idb }));
      recarregarCadastro();
      const salvo = carregarLS();
      if (salvo) {
        const st = mesclar(salvo);
        const fotos = [];
        for (const f of st.fotos) {
          const data = f.data || (idb ? await fotoGet(f.id) : null);
          if (data) fotos.push({ ...f, data });
        }
        st.fotos = fotos;
        setState(st);
        cadGet(st.id).then((r) => r && setRegistroBase(r));
      }
      setCarregado(true);
    })();
  }, []);

  // Salvamento automático contínuo
  useEffect(() => {
    if (!carregado) return;
    const t = setTimeout(() => {
      if (!armaz.ls) return setArmaz((a) => ({ ...a, status: 'sem-ls' }));
      const r = salvarLS(state, { embutirFotos: !armaz.idb });
      if (r.ok) setArmaz((a) => ({ ...a, status: 'ok', em: new Date() }));
      else if (r.quota) {
        if (!armaz.idb) salvarLS(state, { embutirFotos: false });
        setArmaz((a) => ({ ...a, status: 'quota' }));
      } else setArmaz((a) => ({ ...a, status: 'erro' }));
    }, 350);
    return () => clearTimeout(t);
  }, [state, carregado, armaz.ls, armaz.idb]);

  useEffect(() => {
    try {
      history.replaceState(null, '', '#etapa-' + etapa);
    } catch {
      /* ambiente sem history */
    }
    window.scrollTo({ top: 0 });
  }, [etapa]);

  const set = useCallback((fn) => setState((s) => (typeof fn === 'function' ? fn(s) : { ...s, ...fn })), []);
  const setIm = useCallback((k, v) => setState((s) => ({ ...s, imovel: { ...s.imovel, [k]: v } })), []);

  // Fotos: persistência no IndexedDB
  const addFotos = useCallback(async (novas) => {
    let falhaIdb = false;
    for (const f of novas) {
      try {
        await fotoPut(f.id, f.data);
      } catch {
        falhaIdb = true;
      }
    }
    setState((s) => ({ ...s, fotos: [...s.fotos, ...novas] }));
    if (falhaIdb) {
      setArmaz((a) => ({ ...a, idb: false }));
      avisar('Banco de fotos do navegador indisponível — fotos ficam no armazenamento local (limite menor). Exporte backup.', 'aviso', 6000);
    }
  }, [avisar]);
  const delFoto = useCallback(async (id) => {
    setState((s) => ({ ...s, fotos: s.fotos.filter((f) => f.id !== id) }));
    try {
      await fotoDel(id);
    } catch {
      /* ignore */
    }
  }, []);

  const analise = useMemo(() => analisar(state, 'venda'), [state]);
  const analiseLoc = useMemo(() => analisar(state, 'locacao'), [state]);

  const novaVistoria = async () => {
    try {
      await fotosClear();
    } catch {
      /* ignore */
    }
    limparLS();
    setState(estadoInicial({ demo: false }));
    setRegistroBase(null);
    setEtapa(1);
    setConfirmar(null);
    setMenu(false);
    avisar('Nova vistoria iniciada.');
  };

  const emAndamento = (st) => !!(st.imovel.edificio || st.imovel.solicitante || st.imovel.areaPrivativa || st.amostras.length || st.fotos.length);
  const lancar = async ({ tipo, obs }) => {
    const mud = diferencas(registroBase, state);
    const entrada = { em: new Date().toISOString(), tipo, obs: obs || '', campos: mud, por: sessao?.user?.email || '' };
    const rec = { ...state, historico: [...(state.historico || []), entrada], _nuvem: { atualizadoEm: registroBase?._nuvem?.atualizadoEm || null, pendente: true } };
    try {
      await cadPut(rec.id, rec);
    } catch {
      avisar('Não foi possível gravar no cadastro deste navegador. Exporte um backup.', 'erro', 6000);
      return;
    }
    let msg = registroBase ? `${tipo} registrada no cadastro.` : 'Imóvel lançado no cadastro.';
    let tom = 'ok';
    if (sessao && online()) {
      const x = await enviarUm(rec);
      if (x.ok) msg += ' Enviado para a nuvem.';
      else if (x.conflito) { msg += ` ATENÇÃO: ${x.conflito.atualizado_por || 'outra pessoa'} alterou este imóvel na nuvem depois que você abriu. Sua versão ficou guardada no aparelho; resolva no Cadastro.`; tom = 'aviso'; }
      else { msg += ' Sem conexão com a nuvem: fica pendente e será enviado depois.'; tom = 'aviso'; }
    } else if (nuvemConfigurada) { msg += ' Fica pendente até você entrar na nuvem.'; tom = 'aviso'; }
    await recarregarCadastro();
    await fotosClear().catch(() => {});
    limparLS();
    setState(estadoInicial({ demo: false }));
    setRegistroBase(null);
    setLancarOpen(false);
    setEtapa(1);
    avisar(msg + ' Formulário limpo. Para gerar o PDF de novo: menu ⋮ → Cadastro → Gerar PDF.', tom, tom === 'ok' ? 6500 : 8000);
  };
  const carregarRegistro = async (id, destino = 1) => {
    let rec = await cadGet(id);
    const item = cadastro.find((c) => c.id === id);
    if (sessao && online() && item?.naNuvem) {
      const localEm = rec?._nuvem?.atualizadoEm ? new Date(rec._nuvem.atualizadoEm).getTime() : 0;
      const nuvemEm = item.nuvemAtual ? new Date(item.nuvemAtual).getTime() : 0;
      if (!rec || (!rec._nuvem?.pendente && nuvemEm > localEm + 1000)) {
        try {
          avisar('Baixando o imóvel da nuvem…', 'ok', 8000);
          rec = await baixarRegistro(id);
          await cadPut(id, rec);
        } catch (e) {
          if (!rec) return avisar('Não foi possível baixar da nuvem: ' + (e.message || e), 'erro', 6000);
        }
      }
    }
    if (!rec) return avisar('Registro não encontrado.', 'erro');
    await fotosClear().catch(() => {});
    for (const f of rec.fotos || []) if (f.data) await fotoPut(f.id, f.data).catch(() => {});
    setState(mesclar(rec));
    setRegistroBase(rec);
    setCadOpen(false);
    setConfirmar(null);
    setEtapa(destino);
    avisar(rec._nuvem?.conflito ? 'Atenção: este imóvel tem conflito com a versão da nuvem. Resolva no Cadastro.' : destino === 5 ? 'Imóvel carregado. Escolha o documento e gere o PDF; não é preciso editar nada.' : 'Imóvel carregado. Ao terminar, lance a revisão na Etapa 5.', rec._nuvem?.conflito ? 'aviso' : 'ok', 5000);
  };
  const resolverConflito = async (id, lado) => {
    const rec = await cadGet(id);
    if (!rec) return;
    if (lado === 'minha') {
      const x = await enviarUm({ ...rec, _nuvem: { ...rec._nuvem, conflito: null } }, { forcar: true });
      avisar(x.ok ? 'Sua versão foi enviada e passou a valer.' : 'Falha ao enviar: ' + (x.erro || 'conflito'), x.ok ? 'ok' : 'erro');
    } else {
      try { const n = await baixarRegistro(id); await cadPut(id, n); avisar('Versão da nuvem restaurada neste aparelho.'); } catch (e) { avisar('Falha ao baixar: ' + (e.message || e), 'erro'); }
    }
    setConfirmar(null);
    await recarregarCadastro();
  };
  const abrirRegistro = (id, destino = 1) => {
    if (registroBase && state.id === id) { setCadOpen(false); setEtapa(destino); return; }
    const temMudanca = emAndamento(state) && (!registroBase || diferencas(registroBase, state).length > 0);
    if (temMudanca) setConfirmar({ titulo: 'Abrir outro imóvel', texto: registroBase ? 'O imóvel aberto tem mudanças que ainda não foram lançadas no cadastro. Elas serão perdidas.' : 'A vistoria em andamento ainda não foi lançada no cadastro e será perdida. Lance antes, ou exporte um backup.', rotulo: 'Abrir mesmo assim', variant: 'danger', acao: () => carregarRegistro(id, destino) });
    else carregarRegistro(id, destino);
  };
  const excluirRegistro = (r) => setConfirmar({ titulo: 'Excluir do cadastro', texto: `Exclui definitivamente ${r.edificio || r.endereco || 'este imóvel'}${r.unidade ? ' · ' + r.unidade : ''} do cadastro${sessao ? ' (no aparelho e na nuvem, onde fica arquivado e pode ser recuperado pelo administrador)' : ' deste aparelho'}, com fotos, amostras e histórico.`, rotulo: 'Excluir', variant: 'danger', acao: async () => { await cadDel(r.id); if (sessao && r.naNuvem) { try { await excluirNuvem(r.id); } catch (e) { avisar('Excluído do aparelho, mas falhou na nuvem: ' + (e.message || e), 'aviso', 6000); } } await recarregarCadastro(); setConfirmar(null); avisar('Registro excluído.'); } });

  const exportarBackup = async () => {
    const nome = `portela-eval-backup-${(state.imovel.edificio || 'vistoria').replace(/[^\w-]+/g, '-').slice(0, 40)}-${hoje()}.json`;
    const r = await salvarArquivo(nome, JSON.stringify({ app: 'PORTELA EVAL', versaoApp: APP_VERSION, exportadoEm: new Date().toISOString(), estado: state, cadastro: await cadTodos() }), 'application/json');
    avisar(r.ok ? 'Backup gerado (inclui fotos).' : r.msg || 'Falha ao exportar.', r.ok ? 'ok' : 'aviso');
    setMenu(false);
  };
  const importarRef = useRef();
  const aplicarBackup = async (j, origem = 'Backup restaurado') => {
      const st = mesclar(j.estado || j);
      let nCad = 0;
      if (Array.isArray(j.cadastro)) for (const r of j.cadastro) if (r && r.id) { await cadPut(r.id, r).catch(() => {}); nCad++; }
      await recarregarCadastro();
      await fotosClear().catch(() => {});
      for (const f of st.fotos) if (f.data) await fotoPut(f.id, f.data).catch(() => {});
      setState(st);
      setRegistroBase(await cadGet(st.id));
      avisar(`${origem}: ${st.amostras.length} amostras, ${st.fotos.length} fotos${nCad ? `, ${nCad} imóvel(is) no cadastro` : ''}.`);
  };
  const [gitOpen, setGitOpen] = useState(false);
  const [gitSenha, setGitSenha] = useState('');
  const [gitBusy, setGitBusy] = useState(false);
  const carregarDoGit = async (senha, silencioso = false) => {
    setGitBusy(true);
    try {
      const cofre = await baixarCofre();
      const j = await abrirCofre(cofre, senha);
      try { localStorage.setItem('pe-git-senha', senha); localStorage.setItem('pe-git-versao', cofre.geradoEm || ''); } catch {}
      await aplicarBackup(j, 'Dados carregados do git');
      setGitOpen(false); setMenu(false);
    } catch (e) {
      if (!silencioso) avisar(e.message || 'Falha ao carregar os dados do git.', 'erro', 6000);
      if (/Senha/.test(e.message || '')) try { localStorage.removeItem('pe-git-senha'); } catch {}
    }
    setGitBusy(false);
  };
  // Ao abrir o app: se a senha já foi usada neste aparelho e há versão mais nova dos dados no site, carrega sozinho.
  useEffect(() => {
    let senha = null, versao = '';
    try { senha = localStorage.getItem('pe-git-senha'); versao = localStorage.getItem('pe-git-versao') || ''; } catch {}
    if (!senha) return;
    baixarCofre().then((c) => { if ((c.geradoEm || '') > versao) setTimeout(() => carregarDoGit(senha, true), 1500); }).catch(() => {});
  }, []);
  const importarBackup = async (file) => {
    try {
      const txt = await file.text();
      const j = JSON.parse(txt);
      await aplicarBackup(j);
    } catch {
      avisar('Arquivo de backup inválido.', 'erro');
    }
    setMenu(false);
  };

  const E = ETAPAS[etapa - 1];
  const props = { state, set, setIm, analise, analiseLoc, cadastro, abrirRegistro, abrirLancar: () => setLancarOpen(true), registroBase, avisar, addFotos, delFoto, setEtapa, setConfirmar, armaz };

  return (
    <div className="min-h-screen">
      {/* Cabeçalho */}
      <header className="no-print sticky top-0 z-30 bg-ink text-white safe-top">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center gap-3">
          <div className="w-8 h-8 rounded-md border border-white/40 flex items-center justify-center font-mono text-[13px] font-semibold">PE</div>
          <div className="flex-1 leading-tight">
            <div className="font-semibold tracking-wide text-[15px]">PORTELA EVAL</div>
            <div className="text-[11px] text-slate-300">Vistoria e Avaliação · NBR 14.653</div>
          </div>
          {nuvemConfigurada && <NuvemBadge sessao={sessao} nuvem={nuvem} pendentes={cadastro.filter((c) => c.pendente).length} onClick={() => (sessao ? (recarregarCadastro(), setCadOpen(true)) : setLoginOpen(true))} />}
          <SaveBadge armaz={armaz} />
          <button type="button" aria-label="Menu" onClick={() => setMenu(true)} className="w-10 h-10 -mr-2 flex items-center justify-center rounded-lg active:bg-white/10"><MoreVertical className="w-5 h-5" /></button>
        </div>
        {/* trilha de etapas */}
        <div className="max-w-3xl mx-auto px-4 pb-2.5">
          <div className="flex gap-1">
            {ETAPAS.map((e) => (
              <button key={e.n} type="button" onClick={() => setEtapa(e.n)} aria-label={`Etapa ${e.n}`} className="flex-1 py-1.5">
                <span className={cx('block h-1 rounded-full', e.n < etapa ? 'bg-white/70' : e.n === etapa ? 'bg-white' : 'bg-white/20')} />
              </button>
            ))}
          </div>
          <div className="flex items-baseline gap-2 mt-0.5">
            <span className="font-mono text-[11px] text-slate-400">ETAPA {etapa}/5</span>
            <span className="text-[13.5px] font-medium truncate">{E.titulo}</span>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-3 sm:px-4 pt-4 pb-nav print-root">
        {!carregado ? (
          <div className="text-center text-slate-500 py-20">Carregando vistoria salva…</div>
        ) : (
          <div key={etapa} className="fade-in">
            {etapa === 1 && <Step1 {...props} />}
            {etapa === 2 && <Step2 {...props} />}
            {etapa === 3 && <Step3 {...props} />}
            {etapa === 4 && <Step4 {...props} />}
            {etapa === 5 && <Step5 {...props} />}
            <div className="no-print flex gap-2 mt-6">
              <Button icon={ChevronLeft} className="flex-1" disabled={etapa === 1} onClick={() => setEtapa(etapa - 1)}>Anterior</Button>
              {etapa < 5 && <Button variant="primary" className="flex-1" onClick={() => setEtapa(etapa + 1)}>Próxima: {ETAPAS[etapa].curto}<ChevronRight className="w-[18px] h-[18px]" /></Button>}
            </div>
          </div>
        )}
      </main>

      {/* Navegação inferior */}
      <nav className="no-print fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-line safe-bottom">
        <div className="max-w-3xl mx-auto grid grid-cols-5">
          {ETAPAS.map((e) => {
            const on = e.n === etapa;
            const Ic = e.icon;
            const pend = analise.contagem.pendentes + analiseLoc.contagem.pendentes;
            const badge = e.n === 4 && pend ? pend : e.n === 3 && state.fotos.length ? state.fotos.length : null;
            return (
              <button key={e.n} type="button" onClick={() => setEtapa(e.n)} className={cx('relative flex flex-col items-center justify-center h-16 gap-0.5', on ? 'text-ink' : 'text-slate-400')}>
                <Ic className="w-[22px] h-[22px]" strokeWidth={on ? 2.4 : 1.8} />
                <span className={cx('text-[11px]', on && 'font-semibold')}>{e.curto}</span>
                {on && <span className="absolute top-0 left-1/4 right-1/4 h-0.5 bg-ink rounded-b" />}
                {badge ? <span className={cx('absolute top-1.5 right-[22%] min-w-[18px] h-[18px] px-1 rounded-full text-[10.5px] font-bold flex items-center justify-center', e.n === 4 ? 'bg-amber-400 text-ink' : 'bg-slate-200 text-slate-700')}>{badge}</span> : null}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Menu */}
      <CadastroModal open={cadOpen} onClose={() => setCadOpen(false)} cadastro={cadastro} atualId={registroBase ? state.id : null} onAbrir={abrirRegistro} onExcluir={excluirRegistro}
        nuvem={{ configurada: nuvemConfigurada, sessao, estado: nuvem.estado, erro: nuvem.erro, em: nuvem.em }} onSincronizar={() => sincronizar()} onEntrar={() => { setCadOpen(false); setLoginOpen(true); }}
        onConflito={(r) => setConfirmar({ titulo: 'Resolver conflito', texto: `${r.conflito?.por || 'Outra pessoa'} alterou este imóvel na nuvem depois que você o abriu. Escolha qual versão vale. A outra será substituída (o histórico de cada uma fica no laudo da versão escolhida).`, rotulo: 'Manter a minha versão', variant: 'danger', acao: () => resolverConflito(r.id, 'minha'), extra: { rotulo: 'Usar a versão da nuvem', acao: () => resolverConflito(r.id, 'deles') } })} />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} onEntrar={async (email, senha) => { await entrar(email, senha); setLoginOpen(false); avisar('Conectado. Sincronizando o cadastro…'); }} />
      <LancarModal open={lancarOpen} onClose={() => setLancarOpen(false)} existente={!!registroBase} mudancas={lancarOpen ? diferencas(registroBase, state) : []} onConfirmar={lancar} />
      <Modal open={menu} onClose={() => setMenu(false)} title="Vistoria e dados">
        <div className="flex flex-col gap-2">
          <Button icon={FolderOpen} className="justify-start" onClick={() => { setMenu(false); recarregarCadastro(); setCadOpen(true); }}>Cadastro de imóveis ({cadastro.length})</Button>
          {nuvemConfigurada && (sessao
            ? <Button icon={LogOut} className="justify-start" onClick={async () => { await sair(); setMenu(false); avisar('Você saiu da nuvem. O cadastro local continua no aparelho.'); }}>Sair da nuvem ({sessao.user?.email})</Button>
            : <Button icon={LogIn} variant="primary" className="justify-start" onClick={() => { setMenu(false); setLoginOpen(true); }}>Entrar na nuvem (sincronizar cadastro)</Button>)}
          <Button icon={Download} className="justify-start" onClick={exportarBackup}>Exportar backup completo (cadastro + fotos)</Button>
          <Button icon={Download} variant="primary" className="justify-start" onClick={() => setGitOpen((v) => !v)}>Carregar dados salvos no git (senha)</Button>
          {gitOpen && (
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); gitSenha && carregarDoGit(gitSenha.trim()); }}>
              <input type="text" autoComplete="off" value={gitSenha} onChange={(e) => setGitSenha(e.target.value)} placeholder="Senha dos dados" autoCapitalize="none" autoCorrect="off" spellCheck={false} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              <Button type="submit" disabled={gitBusy || !gitSenha}>{gitBusy ? 'Abrindo…' : 'Abrir'}</Button>
            </form>
          )}
          <Button icon={Upload} className="justify-start" onClick={() => importarRef.current?.click()}>Restaurar backup…</Button>
          <input ref={importarRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => e.target.files[0] && importarBackup(e.target.files[0])} />
          <Button icon={RotateCcw} variant="danger" className="justify-start" onClick={() => setConfirmar({ titulo: 'Nova Vistoria / Limpar', texto: 'Apaga a vistoria em andamento (dados, amostras e fotos) sem lançar no cadastro. Os imóveis já lançados continuam no cadastro.', acao: novaVistoria, rotulo: 'Apagar e começar' })}>Nova Vistoria / Limpar</Button>
          <div className="mt-3 text-[12.5px] text-slate-600 bg-slate-50 border border-line rounded-lg p-3 flex gap-2">
            <Info className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Os dados ficam salvos só neste aparelho e navegador (salvamento automático). Limpar dados do Safari apaga a vistoria — use o backup para guardar ou transferir.
              {state.fotos.length > 0 && ` Fotos: ${state.fotos.length} (${(state.fotos.reduce((s, f) => s + (f.bytes || 0), 0) / 1048576).toFixed(1)} MB).`}</span>
          </div>
          <div className="text-[11px] text-slate-400 text-center mt-1">PORTELA EVAL v{APP_VERSION}</div>
        </div>
      </Modal>

      <Modal open={!!confirmar} onClose={() => setConfirmar(null)} title={confirmar?.titulo}
        footer={<><Button onClick={() => setConfirmar(null)}>Cancelar</Button>{confirmar?.extra && <Button onClick={() => confirmar.extra.acao()}>{confirmar.extra.rotulo}</Button>}<Button variant={confirmar?.variant || 'primary'} onClick={() => confirmar?.acao()}>{confirmar?.rotulo || 'Confirmar'}</Button></>}>
        <p className="text-[14.5px] text-slate-700">{confirmar?.texto}</p>
      </Modal>

      {toast && (
        <div className="no-print fixed left-3 right-3 bottom-[calc(env(safe-area-inset-bottom)+76px)] z-[60] flex justify-center pointer-events-none">
          <div className={cx('fade-in max-w-md px-4 py-3 rounded-xl shadow-lg text-[14px] flex gap-2 items-start pointer-events-auto',
            toast.tipo === 'erro' ? 'bg-red-700 text-white' : toast.tipo === 'aviso' ? 'bg-amber-300 text-ink' : 'bg-ink text-white')}>
            {toast.tipo === 'ok' ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <AlertTriangle className="w-5 h-5 shrink-0" />}
            <span>{toast.msg}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function NuvemBadge({ sessao, nuvem, pendentes, onClick }) {
  const txt = !sessao ? 'Entrar' : nuvem.estado === 'sincronizando' ? 'Sincronizando' : nuvem.estado === 'erro' ? 'Erro nuvem' : pendentes ? `${pendentes} pendente(s)` : 'Nuvem';
  const cor = !sessao ? 'text-slate-300' : nuvem.estado === 'erro' || pendentes ? 'text-amber-300' : 'text-emerald-300';
  return <button type="button" onClick={onClick} className={cx('flex items-center gap-1 text-[11px] h-8 px-1.5 rounded', cor)}><Cloud className="w-3.5 h-3.5" />{txt}</button>;
}

function SaveBadge({ armaz }) {
  if (armaz.status === 'ok') return <span className="hidden min-[380px]:flex items-center gap-1 text-[11px] text-slate-300"><CheckCircle2 className="w-3.5 h-3.5" />Salvo</span>;
  if (armaz.status === 'quota') return <span className="flex items-center gap-1 text-[11px] text-amber-300"><AlertTriangle className="w-3.5 h-3.5" />Memória cheia</span>;
  return <span className="flex items-center gap-1 text-[11px] text-amber-300"><CloudOff className="w-3.5 h-3.5" />Sem salvamento</span>;
}
