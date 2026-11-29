-- PORTELA EVAL — configuração do Supabase (rodar uma vez no SQL Editor do projeto)
-- Cria: lista de membros autorizados, tabela de vistorias (cadastro + histórico),
-- regras de acesso (RLS) e o bucket privado de fotos.

-- 1) Membros autorizados (só estes e-mails acessam os dados)
create table if not exists public.membros (
  email text primary key,
  nome  text,
  criado_em timestamptz not null default now()
);
alter table public.membros enable row level security;

create or replace function public.eh_membro() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membros m where lower(m.email) = lower(auth.jwt() ->> 'email'));
$$;

drop policy if exists "membro le membros" on public.membros;
create policy "membro le membros" on public.membros for select to authenticated using (public.eh_membro());

-- >>> TROQUE pelos e-mails reais de Bruna e Diogo antes de rodar <<<
insert into public.membros (email, nome) values
  ('EMAIL_DA_BRUNA@exemplo.com', 'Bruna'),
  ('EMAIL_DO_DIOGO@exemplo.com', 'Diogo')
on conflict (email) do nothing;

-- 2) Vistorias (cada imóvel do cadastro; dados completos em JSON, sem as imagens)
create table if not exists public.vistorias (
  id             text primary key,
  dados          jsonb not null,
  endereco       text,
  edificio       text,
  unidade        text,
  bairro         text,
  tipologia      text,
  area           text,
  n_rev          int  not null default 0,
  ultimo_tipo    text,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  atualizado_por text default (auth.jwt() ->> 'email'),
  excluido       boolean not null default false
);
create index if not exists vistorias_endereco_idx on public.vistorias (lower(endereco));
alter table public.vistorias enable row level security;

drop policy if exists "membro le" on public.vistorias;
drop policy if exists "membro insere" on public.vistorias;
drop policy if exists "membro atualiza" on public.vistorias;
create policy "membro le"       on public.vistorias for select to authenticated using (public.eh_membro());
create policy "membro insere"   on public.vistorias for insert to authenticated with check (public.eh_membro());
create policy "membro atualiza" on public.vistorias for update to authenticated using (public.eh_membro()) with check (public.eh_membro());
-- Sem política de DELETE: exclusão é lógica (excluido = true), nada se perde.

create or replace function public.vistorias_carimbo() returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.jwt() ->> 'email';
  return new;
end $$;
drop trigger if exists vistorias_carimbo on public.vistorias;
create trigger vistorias_carimbo before insert or update on public.vistorias
  for each row execute function public.vistorias_carimbo();

-- 3) Fotos: bucket privado; caminho = <id da vistoria>/<id da foto>.jpg
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', false)
on conflict (id) do nothing;

drop policy if exists "membro le fotos" on storage.objects;
drop policy if exists "membro envia fotos" on storage.objects;
drop policy if exists "membro atualiza fotos" on storage.objects;
create policy "membro le fotos"       on storage.objects for select to authenticated using (bucket_id = 'fotos' and public.eh_membro());
create policy "membro envia fotos"    on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and public.eh_membro());
create policy "membro atualiza fotos" on storage.objects for update to authenticated using (bucket_id = 'fotos' and public.eh_membro());
