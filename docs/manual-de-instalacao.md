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
Sem backend, os dados ficam no `localStorage` do navegador. Eles permanecem naquele perfil de navegador e computador. Limpar os dados do site ou trocar de navegador pode removê-los. Faça backup antes de limpar os dados do navegador.

## 5. Configurar Supabase
1. Crie um projeto no Supabase.
2. No SQL Editor, execute `database/schema.sql`.
3. Em Project Settings > API, copie a Project URL e a chave `anon`/publishable.
4. Preencha `SUPABASE_URL` e `SUPABASE_ANON_KEY` em `assets/js/supabase.js`.
5. Habilite Auth (por exemplo, e-mail/senha) e defina os usuários autorizados.
6. Mantenha RLS habilitado. A política incluída limita cada usuário autenticado aos próprios registros.

**Atenção:** o frontend entregue nesta versão ainda utiliza `localStorage`; preencher as chaves apenas configura o cliente Supabase, não migra automaticamente os CRUDs para o banco. Para operação multiusuário, é necessário implementar a camada de sincronização e o fluxo de autenticação antes de inserir dados reais. Não desative RLS e nunca publique a chave `service_role`.

## 6. Publicar
- Netlify/Cloudflare Pages: envie a pasta do projeto como site estático.
- GitHub Pages: publique o conteúdo da pasta na branch/pasta configurada.
- Use HTTPS e configure autenticação e políticas de acesso antes do uso corporativo.

## 7. Segurança e governança
- Não registre dados pessoais ou confidenciais sem autorização interna.
- Defina quem pode cadastrar, aprovar, editar e excluir.
- Faça cópias de segurança periódicas.
- O sistema não representa aprovação formal de projeto ou melhoria; os status são preenchidos pelos usuários.
