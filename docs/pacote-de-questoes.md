# Pacotes de questões licenciadas

A MAUV aceita questões de fornecedores **com quem existe licença de uso**. O fornecedor entrega um arquivo `.json` no formato abaixo e a pessoa importa em **Meu perfil → Integrações e dados → Questões licenciadas**.

Nenhum fornecedor real vem configurado. Não importe questões copiadas de provas ou de sites sem autorização de quem detém os direitos.

## O que acontece na importação

- O arquivo é conferido: formato, assuntos existentes no catálogo, gabarito entre as alternativas, ids sem repetição e validade da licença.
- Se algo estiver errado, nada é importado e a tela mostra os problemas.
- As questões passam a aparecer no banco de questões, simulados, batalhas e chefes de fase.
- Cada questão mostra no rodapé o fornecedor, o titular dos direitos e a licença.
- O pacote fica salvo no navegador e, com login, na conta da pessoa.
- Remover o pacote tira as questões do banco; o histórico de respostas continua, com um aviso no lugar do enunciado.

## Formato (`mauv-questoes-v1`)

| Campo | Obrigatório | Descrição |
|---|---|---|
| `formato` | sim | Sempre `"mauv-questoes-v1"` |
| `id` | sim | Identificador do pacote: 3 a 40 letras minúsculas, números ou hífens |
| `titulo` | sim | Nome exibido para a pessoa |
| `fornecedor` | sim | Nome do fornecedor |
| `titular` | sim | Quem detém os direitos das questões |
| `licenca` | sim | Termos resumidos da licença (ex.: "uso individual, não comercial") |
| `validoAte` | não | Data `AAAA-MM-DD`. Pacotes vencidos são recusados |
| `questoes` | sim | Lista com 1 a 5.000 questões |

Cada questão:

| Campo | Descrição |
|---|---|
| `id` | Único dentro do pacote |
| `topicId` | Assunto do catálogo da MAUV (lista abaixo) |
| `boardStyle` | `cebraspe`, `fgv`, `fcc` ou `vunesp` |
| `difficulty` | `facil`, `medio` ou `dificil` |
| `year` | Ano da questão |
| `statement` | Enunciado |
| `options` | 2 a 5 alternativas `{ "id": "a", "text": "..." }`. Para certo/errado use `c` e `e` |
| `answerId` | Id da alternativa correta |
| `explanation` | Comentário do gabarito |

Exemplo completo (fictício): [`exemplo-pacote-ficticio.json`](./exemplo-pacote-ficticio.json).

## Assuntos do catálogo

| Disciplina | `topicId` |
|---|---|
| Língua Portuguesa | `port-interp`, `port-conc`, `port-crase`, `port-pont`, `port-reg` |
| Direito Constitucional | `const-princ`, `const-dir`, `const-rem`, `const-org`, `const-adm` |
| Direito Administrativo | `adm-princ`, `adm-atos`, `adm-poderes`, `adm-agentes`, `adm-licit` |
| Raciocínio Lógico-Matemático | `rlm-prop`, `rlm-equiv`, `rlm-porc`, `rlm-comb` |
| Noções de Informática | `info-seg`, `info-redes`, `info-plan`, `info-so` |
| Administração Pública | `admpub-modelos`, `admpub-gov`, `admpub-plan`, `admpub-qual` |

Para aceitar outras disciplinas, é preciso ampliar o catálogo em `src/data/demo/subjects.ts`.
