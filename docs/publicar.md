# Como publicar a MAUV Concursos

Este guia leva o site do código para um endereço na internet, com login, sincronização e IA ligados. Cada parte é independente: o site funciona sem Supabase e sem IA, só com menos recursos.

## 1. Hospedagem (Vercel)

1. Crie uma conta em vercel.com e escolha **Add New → Project**.
2. Importe o repositório `mauv-concursos` do GitHub. A Vercel reconhece o Next.js sozinha.
3. Clique em **Deploy**. Em poucos minutos o site fica no ar num endereço `*.vercel.app`.
4. (Opcional) Em **Settings → Domains**, conecte um domínio próprio.

## 2. Contas e sincronização (Supabase)

1. Crie um projeto em supabase.com.
2. No painel do projeto, abra **SQL Editor** e rode, nesta ordem, o conteúdo de:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_user_state_sync.sql`
3. Em **Authentication → URL Configuration**:
   - **Site URL**: o endereço do site (ex.: `https://mauv-concursos.vercel.app`).
   - **Redirect URLs**: adicione `https://SEU-ENDERECO/entrar` (e `http://localhost:3000/entrar` para testes).
4. Em **Authentication → Providers → Email**, deixe o login por e-mail ligado.
5. Em **Project Settings → API**, copie a **Project URL** e a chave **anon public**.
6. Na Vercel, em **Settings → Environment Variables**, cadastre:
   - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = chave anon public
7. Faça um novo deploy (**Deployments → Redeploy**). As variáveis `NEXT_PUBLIC_` entram no site na hora do build.

O e-mail padrão do Supabase tem limite baixo de envios por hora. Para uso real, configure um SMTP próprio em **Authentication → SMTP Settings**.

## 3. IA (Anthropic / Claude)

1. Crie uma conta em console.anthropic.com, adicione créditos e gere uma chave de API.
2. Na Vercel, cadastre `ANTHROPIC_API_KEY` com a chave. **Não** use o prefixo `NEXT_PUBLIC_`.
3. Redeploy. A página MAUV Intelligence passa a mostrar "Análise da semana com IA" e a leitura de editais em PDF passa a usar a IA.

Proteções já incluídas:
- A chave só existe no servidor; o código do navegador nunca a recebe.
- Com o Supabase ligado, só quem está logado usa a IA.
- Cada pessoa (ou endereço, sem login) tem limite de 20 pedidos por hora (`AI_REQUESTS_PER_HOUR`).
- Defina um limite de gastos mensal no console da Anthropic.

## 4. Conferência final

- [ ] O site abre e o modo demonstração funciona.
- [ ] Em **Meu perfil → Integrações e dados**, os itens aparecem como "Ativo".
- [ ] Entrar com e-mail funciona e, em outro navegador, o progresso aparece.
- [ ] Ler um edital em PDF preenche o formulário.
- [ ] A análise com IA aparece na MAUV Intelligence (com 10 ou mais respostas).
