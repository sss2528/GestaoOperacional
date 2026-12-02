# Central de Gestão Operacional

Aplicação web sem framework, feita com HTML, CSS e JavaScript ES Modules. O sistema permite registrar e gerenciar ideias, projetos, atividades, processos e documentos.

## O que funciona nesta versão
- CRUD completo para as cinco áreas (criar, listar, editar e excluir).
- Pesquisa global (atalho `Ctrl + K`) e filtros na área de ideias.
- Visualização de projetos em cards ou Kanban.
- Visualização de atividades em lista ou Kanban.
- Consulta detalhada de processos.
- Indicadores calculados diretamente dos registros cadastrados.
- Persistência local no navegador por `localStorage`.
- Layout responsivo.

## Executar localmente
Como o projeto usa módulos JavaScript, abra por um servidor HTTP local (não dê duplo clique no HTML). Na pasta do projeto:

```bash
python -m http.server 8000
```

Acesse `http://localhost:8000`.

## Persistência e Supabase
Por padrão, a aplicação salva os dados no navegador em que foi aberta. Isso é útil para começar e testar, mas **não sincroniza entre computadores ou usuários**. O arquivo `assets/js/supabase.js` deixa os campos de configuração preparados; a integração remota completa requer habilitar o modo Supabase e aplicar `database/schema.sql`. Não insira `service_role` no navegador. Use apenas a chave `anon`/publishable e políticas RLS.

## Publicação
Publique a pasta em um host estático que sirva arquivos HTML/JS/CSS (por exemplo, Netlify, Cloudflare Pages ou GitHub Pages). Para uso empresarial com vários usuários, configure Supabase, autenticação e RLS antes de disponibilizar dados reais.

## Limitações importantes
- A versão inicial não implementa login nem sincronização Supabase ativa; o armazenamento é local.
- Os documentos são referências (URL/caminho), não upload de arquivos.
- A pesquisa global encontra registros por texto, mas os filtros por texto e status estão disponíveis em Ideias, Projetos e Atividades; Documentação possui busca e filtro por categoria.
- Kanban é uma visualização; a alteração de status é feita pelo formulário de edição.

## Correção da versão revisada
Foi corrigido um erro de sintaxe no módulo de Documentação que impedia o carregamento do conjunto de módulos JavaScript. Os arquivos JS foram novamente verificados com o parser do Node.js.
