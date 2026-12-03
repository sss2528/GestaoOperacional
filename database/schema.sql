-- Central de Gestão Operacional | Supabase / PostgreSQL
-- Modelo compartilhado: todos os usuários autenticados veem e gerenciam os mesmos registros.
-- Execute no SQL Editor do Supabase. O script é idempotente e não apaga registros existentes.
create extension if not exists pgcrypto;

create table if not exists public.ideias (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete restrict,
 titulo text not null, descricao text, problema text, setor text, solucao text, beneficio text,
 prioridade text check (prioridade in ('Baixa','Média','Alta','Crítica')),
 complexidade text check (complexidade in ('Baixa','Média','Alta')),
 responsavel text, status text not null default 'Nova' check (status in ('Nova','Em análise','Aprovada','Em desenvolvimento','Implementada','Descartada')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.projetos (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete restrict,
 nome text not null, descricao text, objetivo text, responsavel text, setor text, data_inicio date, prazo date,
 prioridade text check (prioridade in ('Baixa','Média','Alta','Crítica')),
 status text not null default 'Planejamento' check (status in ('Planejamento','Em andamento','Em revisão','Concluído','Pausado')),
 etapas text, observacoes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.atividades (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete restrict,
 projeto_id uuid references public.projetos(id) on delete set null, titulo text not null, descricao text, responsavel text, prazo date,
 prioridade text check (prioridade in ('Baixa','Média','Alta','Crítica')),
 status text not null default 'Pendente' check (status in ('Pendente','Em andamento','Concluída','Bloqueada')),
 projeto text, observacoes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.processos (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete restrict,
 nome text not null, setor text, objetivo text, responsavel text, descricao text, etapas text, entradas text, saidas text,
 atencao text, problemas text, melhorias text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.documentos (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete restrict,
 titulo text not null, categoria text not null, descricao text, responsavel text, referencia text, data date,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create index if not exists ideias_status_idx on public.ideias(status);
create index if not exists projetos_status_idx on public.projetos(status);
create index if not exists atividades_prazo_idx on public.atividades(prazo);
create index if not exists processos_nome_idx on public.processos(nome);
create index if not exists documentos_categoria_idx on public.documentos(categoria);

create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end; $$;
do $$ declare t text; begin
 foreach t in array array['ideias','projetos','atividades','processos','documentos'] loop
  execute format('drop trigger if exists set_updated_at on public.%I',t);
  execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',t);
 end loop;
end $$;

-- RLS permanece habilitado. Acesso compartilhado somente para usuários autenticados.
do $$ declare t text; begin
 foreach t in array array['ideias','projetos','atividades','processos','documentos'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists "user owns rows" on public.%I',t);
  execute format('drop policy if exists "shared authenticated access" on public.%I',t);
  execute format('drop policy if exists "shared read" on public.%I',t);
  execute format('drop policy if exists "shared insert" on public.%I',t);
  execute format('drop policy if exists "shared update" on public.%I',t);
  execute format('drop policy if exists "shared delete" on public.%I',t);
  execute format('create policy "shared read" on public.%I for select to authenticated using (true)',t);
  execute format('create policy "shared insert" on public.%I for insert to authenticated with check (auth.uid() = user_id)',t);
  execute format('create policy "shared update" on public.%I for update to authenticated using (true) with check (true)',t);
  execute format('create policy "shared delete" on public.%I for delete to authenticated using (true)',t);
  execute format('grant select, insert, update, delete on public.%I to authenticated',t);
 end loop;
end $$;

-- Ativa eventos do Realtime para sincronizar alterações entre navegadores.
do $$ declare t text; begin
 foreach t in array array['ideias','projetos','atividades','processos','documentos'] loop
  if not exists (select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=t) then
   execute format('alter publication supabase_realtime add table public.%I',t);
  end if;
 end loop;
end $$;
