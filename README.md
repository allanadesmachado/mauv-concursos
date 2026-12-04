# MAUV Concursos

Plataforma de preparação para concursos públicos com planejamento, banco de questões, revisões espaçadas, simulados, gamificação (MAUV Quest) e recomendações transparentes (MAUV Intelligence).

> Sem nenhuma configuração, o app roda no navegador e salva os dados localmente. Com as variáveis do Supabase e da Anthropic, ganha login por e-mail, sincronização entre dispositivos e IA. O estado de cada integração aparece dentro do app em *Meu perfil → Integrações e dados*. Para colocar no ar, siga [docs/publicar.md](docs/publicar.md).

## Como rodar

Requisitos: Node.js 20 ou superior.

```bash
npm install
npm run dev        # abre em http://localhost:3000
```

Outros comandos:

| Comando | O que faz |
|---|---|
| `npm run build` | Gera a versão de produção (também verifica os tipos) |
| `npm run start` | Serve a versão de produção |
| `npm test` | Roda os testes das regras de negócio (XP, domínio, planejamento…) |
| `npm run typecheck` | Verifica os tipos do TypeScript |
| `npm run lint` | Verifica o padrão do código |

Na tela inicial você pode **criar seu plano** (onboarding em 8 passos) ou **explorar com dados de demonstração**, um perfil fictício com quatro semanas de estudo simuladas.

## O que funciona

| Recurso | Situação |
|---|---|
| Planejamento, cronograma, replanejamento | ✅ Funcional (calculado no navegador) |
| Banco de questões, simulados, batalhas, chefes de fase | ✅ Funcional, com **72 questões demonstrativas originais**, escritas para este projeto e marcadas como tal. Não são questões de provas reais |
| Flashcards e revisão espaçada | ✅ Funcional (algoritmo SM-2 simplificado) |
| XP, níveis, missões, conquistas, sequência | ✅ Funcional e idempotente: o mesmo evento nunca pontua duas vezes |
| MAUV Intelligence | ✅ Recomendações **por regras** (8 regras explícitas, com evidências). Com a IA ligada, também escreve uma **análise semanal**, gerada no servidor a partir só dos números de desempenho |
| Editais e concursos | ✅ Cadastro manual, status, favoritos, comparação. Os exemplos são **fictícios** e identificados como tal |
| Importar edital em PDF | ✅ Lê o PDF no servidor (sem guardar o arquivo), encontra cargo, órgão, banca, data, remuneração, escolaridade e disciplinas, e preenche o formulário para revisão. Usa regras e, com a IA ligada, refina com IA. PDFs escaneados (só imagem) ainda não são lidos |
| Login e sincronização entre dispositivos | ✅ Login por link no e-mail (Supabase). O progresso é salvo na conta e vale a versão mais recente. Precisa das variáveis do Supabase |
| Questões de fornecedores licenciados | ✅ Importação de pacotes `.json` com fornecedor e licença em cada questão ([formato](docs/pacote-de-questoes.md)). Nenhum fornecedor real vem incluído |
| Notificações | 🟡 As preferências são salvas; os avisos aparecem só dentro do app |

## Arquitetura (em linguagem simples)

```
src/
  app/              Rotas (cada pasta é uma página). Next.js App Router
  features/         Telas e componentes de cada área (dashboard, quest, questões…)
  components/       Peças visuais reutilizáveis (botões, painéis, gráficos, diálogos)
  domain/           Regras de negócio puras, sem tela, testáveis isoladamente
    engine.ts         Ponto único que registra respostas, sessões e XP
    gamification/     XP, níveis, missões, conquistas, sequência
    learning/         Domínio por assunto e revisão espaçada
    planning/         Gerador de cronograma e replanejamento
    intelligence/     Diagnóstico, recomendações por regras, séries históricas
    exams/            Catálogo de batalhas, chefes, temporadas e comparação de editais
    editais/          Leitura de edital por regras (texto do PDF → rascunho do concurso)
    questions/        Formato e validação dos pacotes de questões licenciadas
  app/api/          Rotas do servidor: leitura de PDF, análise com IA e status
  data/demo/        Conteúdo demonstrativo original (disciplinas, questões, flashcards)
  services/         Armazenamento, sincronização (Supabase), IA (só servidor) e status das integrações
  store/            Estado global da aplicação (Zustand)
supabase/migrations Esquema do banco (0002 = tabela usada pela sincronização)
docs/               Guia de publicação e formato dos pacotes de questões
```

**Decisões principais**

- **Regras separadas das telas.** Todo cálculo (XP, domínio, plano) fica em `src/domain`, coberto por testes. As telas apenas exibem o resultado.
- **Um único motor de pontuação.** Qualquer ação que dá XP passa por `domain/engine.ts`, que grava cada ganho com uma chave única (idempotência). O XP nunca é retirado; descansar não é punido.
- **Local primeiro, conta depois.** O app sempre salva no navegador (funciona sem internet). Com login, `services/sync.ts` envia uma cópia para a tabela `user_state` do Supabase e, ao entrar em outro dispositivo, traz a versão mais recente. Dados de demonstração e estados vazios nunca são enviados.
- **Inteligência explicável.** Cada recomendação mostra a regra que a gerou e os dados usados. A análise com IA roda no servidor, recebe só números de desempenho (sem nome ou e-mail) e é marcada como gerada por IA.
- **Dados demonstrativos coerentes.** O perfil de demonstração é gerado reproduzindo quatro semanas de atividade pelo mesmo motor real, então todos os números batem entre si.

## Variáveis de ambiente

Copie `.env.example` para `.env.local` (ou cadastre na hospedagem). **Nenhuma variável é obrigatória.**

| Variável | Uso | Pode ir ao navegador? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Endereço do projeto Supabase (login e sincronização) | Sim, é pública |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública do Supabase, protegida pelas regras de acesso (RLS) | Sim, é pública |
| `ANTHROPIC_API_KEY` | Chave da IA (Anthropic / Claude) | **Não.** Só no servidor, nunca com prefixo `NEXT_PUBLIC_` |
| `AI_MODEL` | Modelo de IA (padrão `claude-opus-5-5`) | Não precisa |
| `AI_REQUESTS_PER_HOUR` | Limite de pedidos de IA por pessoa por hora (padrão 20) | Não precisa |

O código que usa a chave da IA importa `server-only`: se alguém tentar usá-lo numa tela, o build falha.
