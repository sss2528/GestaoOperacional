-- Central de Gestão Operacional | Supabase / PostgreSQL
-- Execute no SQL Editor do projeto Supabase.
-- O schema abaixo usa isolamento por usuário autenticado.
create extension if not exists pgcrypto;

create table if not exists public.ideias (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 titulo text not null,
 descricao text,
 problema text,
 setor text,
 solucao text,
 beneficio text,
 prioridade text check (prioridade in ('Baixa','Média','Alta','Crítica')),
 complexidade text check (complexidade in ('Baixa','Média','Alta')),
 responsavel text,
 status text not null default 'Nova' check (status in ('Nova','Em análise','Aprovada','Em desenvolvimento','Implementada','Descartada')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.projetos (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 nome text not null,
 descricao text,
 objetivo text,
 responsavel text,
 setor text,
 data_inicio date,
 prazo date,
 prioridade text check (prioridade in ('Baixa','Média','Alta','Crítica')),
 status text not null default 'Planejamento' check (status in ('Planejamento','Em andamento','Em revisão','Concluído','Pausado')),
 etapas text,
 observacoes text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.atividades (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 projeto_id uuid references public.projetos(id) on delete set null,
 titulo text not null,
 descricao text,
 responsavel text,
 prazo date,
 prioridade text check (prioridade in ('Baixa','Média','Alta','Crítica')),
 status text not null default 'Pendente' check (status in ('Pendente','Em andamento','Concluída','Bloqueada')),
 projeto text,
 observacoes text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.processos (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 nome text not null,
 setor text,
 objetivo text,
 responsavel text,
 descricao text,
 etapas text,
 entradas text,
 saidas text,
 atencao text,
 problemas text,
 melhorias text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.documentos (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 titulo text not null,
 categoria text not null,
 descricao text,
 responsavel text,
 referencia text,
 data date,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);

create index if not exists ideias_user_status_idx on public.ideias(user_id,status);
create index if not exists projetos_user_status_idx on public.projetos(user_id,status);
create index if not exists atividades_user_prazo_idx on public.atividades(user_id,prazo);
create index if not exists processos_user_nome_idx on public.processos(user_id,nome);
create index if not exists documentos_user_categoria_idx on public.documentos(user_id,categoria);

-- Atualização automática de updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

do $$
declare t text;
begin
 foreach t in array array['ideias','projetos','atividades','processos','documentos'] loop
  execute format('drop trigger if exists set_updated_at on public.%I',t);
  execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()',t);
 end loop;
end $$;

alter table public.ideias enable row level security;
alter table public.projetos enable row level security;
alter table public.atividades enable row level security;
alter table public.processos enable row level security;
alter table public.documentos enable row level security;

-- Cada usuário autenticado só pode acessar os próprios registros.
do $$
declare t text;
begin
 foreach t in array array['ideias','projetos','atividades','processos','documentos'] loop
  execute format('drop policy if exists "user owns rows" on public.%I',t);
  execute format('create policy "user owns rows" on public.%I for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id)',t);
 end loop;
end $$;
