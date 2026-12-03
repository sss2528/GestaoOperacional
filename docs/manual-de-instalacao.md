# Manual de instalação e configuração

## 1. Requisitos
- Navegador atualizado.
- Servidor estático/local para servir os arquivos (os módulos ES não funcionam corretamente via `file://`).
- Para armazenamento compartilhado: projeto Supabase.

## 2. Executar no computador
1. Extraia `central-gestao-operacional.zip`.
2. Abra um terminal dentro da pasta `central-gestao-operacional`.
3. Execute `python -m http.server 8000`.
4. Acesse `http://localhost:8000`.

## 3. Como utilizar
- Painel principal: resumo automático dos registros.
- Banco de ideias: cadastre problema, solução, benefício, setor, prioridade e status.
- Projetos: organize objetivo, responsável, datas, etapas e status. Alterne entre Cards e Kanban.
- Atividades: registre tarefas e prazos. Alterne entre Lista e Kanban.
- Mapeamento de processos: documente funcionamento, entradas, saídas, pontos de atenção e melhorias; use Consultar para ler a ficha completa.
- Documentação: registre metadados e URL/caminho para documentos mantidos no repositório corporativo.
- Indicadores: totais calculados a partir dos registros existentes.

## 4. Dados locais
Sem backend, os dados ficam no `localStorage` do navegador e não são compartilhados. Com Supabase configurado, os dados novos ficam no PostgreSQL remoto. Dados antigos do `localStorage` não são migrados automaticamente.

## 5. Configurar Supabase
1. Crie um projeto no Supabase.
2. No SQL Editor, execute `database/schema.sql`.
3. Em Project Settings > API, copie a Project URL e a chave `anon`/publishable.
4. Preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY` em `assets/js/supabase.js`.
5. Em Authentication > Providers, habilite Email.
6. Desative o cadastro público de usuários em Authentication > Settings (ou Sign In / Providers, conforme a versão do painel).
7. Execute o script atualizado para habilitar políticas compartilhadas: qualquer usuário autenticado pode consultar, cadastrar, editar e excluir os registros das cinco áreas.
8. Crie uma conta por funcionário em Authentication > Users e compartilhe as credenciais por um canal seguro.
9. Mantenha RLS habilitado. Não desative as políticas nem exponha a chave `service_role`.

**Atenção:** com Supabase configurado, os cadastros, consultas, edições e exclusões são feitos no banco remoto e as alterações são propagadas aos outros navegadores via Realtime. Registros antigos que estejam apenas no `localStorage` não são enviados automaticamente; faça a migração antes de apagar os dados locais.

## 6. Publicar
- Netlify/Cloudflare Pages: envie a pasta do projeto como site estático.
- GitHub Pages: publique o conteúdo da pasta na branch/pasta configurada.
- Use HTTPS e configure autenticação e políticas de acesso antes do uso corporativo.

## 7. Segurança e governança
- Não registre dados pessoais ou confidenciais sem autorização interna.
- Defina quem pode cadastrar, aprovar, editar e excluir.
- Faça cópias de segurança periódicas.
- O sistema não representa aprovação formal de projeto ou melhoria; os status são preenchidos pelos usuários.
