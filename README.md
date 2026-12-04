# MAUV Concursos

Plataforma de preparação para concursos públicos com planejamento, banco de questões, revisões espaçadas, simulados, gamificação (MAUV Quest) e recomendações transparentes (MAUV Intelligence).

> **Esta é a primeira versão funcional.** Ela roda inteiramente no navegador e salva os dados localmente, sem login e sem servidor de dados. Tudo o que depende de serviços externos está marcado como **planejado**, tanto aqui quanto dentro do app (em *Meu perfil → Integrações e dados*).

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

## O que é real e o que é simulado

| Recurso | Situação |
|---|---|
| Planejamento, cronograma, replanejamento | ✅ Funcional (calculado no navegador) |
| Banco de questões, simulados, batalhas, chefes de fase | ✅ Funcional, com **72 questões demonstrativas originais**, escritas para este projeto e marcadas como tal. Não são questões de provas reais |
| Flashcards e revisão espaçada | ✅ Funcional (algoritmo SM-2 simplificado) |
| XP, níveis, missões, conquistas, sequência | ✅ Funcional e idempotente: o mesmo evento nunca pontua duas vezes |
| MAUV Intelligence | ✅ Funcional **por regras** (8 regras explícitas, cada uma com evidências). **Não usa modelo de IA** |
| Editais e concursos | ✅ Cadastro manual, status, favoritos, comparação. Os exemplos são **fictícios** e identificados como tal |
| Importar edital em PDF | 🟡 Interface pronta: seleciona o arquivo, mas a extração automática ainda **não existe** e direciona para o cadastro manual |
| Login e sincronização entre dispositivos | 🟡 Planejado: o esquema do banco está pronto em `supabase/migrations`, mas a conexão não está implementada |
| Provedor de IA | 🟡 Planejado: a interface `InsightProvider` permite plugar um provedor no servidor |
| Questões de fornecedores licenciados | 🟡 Planejado: o campo `source` das questões já prevê outras origens |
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
  data/demo/        Conteúdo demonstrativo original (disciplinas, questões, flashcards)
  services/         Armazenamento e status das integrações externas
  store/            Estado global da aplicação (Zustand)
supabase/migrations Esquema do banco preparado para o futuro
```

**Decisões principais**

- **Regras separadas das telas.** Todo cálculo (XP, domínio, plano) fica em `src/domain`, coberto por testes. As telas apenas exibem o resultado.
- **Um único motor de pontuação.** Qualquer ação que dá XP passa por `domain/engine.ts`, que grava cada ganho com uma chave única (idempotência). O XP nunca é retirado; descansar não é punido.
- **Armazenamento trocável.** Os dados passam pela interface `StateRepository` (`services/storage`). Hoje ela usa o `localStorage` do navegador; amanhã pode usar o Supabase sem mudar as telas.
- **Inteligência explicável.** Cada recomendação mostra a regra que a gerou e os dados usados. Um provedor de IA futuro implementará a mesma interface, rodando no servidor.
- **Dados demonstrativos coerentes.** O perfil de demonstração é gerado reproduzindo quatro semanas de atividade pelo mesmo motor real, então todos os números batem entre si.

## Variáveis de ambiente

Copie `.env.example` para `.env.local`. **Nenhuma variável é obrigatória nesta versão.**

| Variável | Uso | Pode ir ao navegador? |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Endereço do projeto Supabase (futuro) | Sim, é pública |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública do Supabase (futuro), protegida pelas regras de acesso (RLS) | Sim, é pública |
| `AI_PROVIDER_API_KEY` | Chave do provedor de IA (futuro) | **Não.** Só no servidor, nunca com prefixo `NEXT_PUBLIC_` |

## Próximas integrações

1. **Supabase:** autenticação, aplicação da migração `0001_initial_schema.sql` e uma implementação de `StateRepository` que sincroniza os dados. O XP deve ser concedido por uma função no servidor.
2. **Provedor de IA:** uma rota de servidor que implementa `InsightProvider`, sem expor a chave.
3. **Questões licenciadas:** importação com origem e licença registradas em cada questão.
4. **Leitura de PDF de editais:** extração no servidor, com revisão manual antes de salvar.

## Tecnologias

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Zustand · Zod · Lucide · Vitest
