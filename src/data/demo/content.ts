import type { Flashcard, Summary } from "@/domain/types";
import { getTopic } from "./subjects";

/** Flashcards e resumos demonstrativos, elaborados para esta versão. */

function fc(id: string, topicId: string, front: string, back: string): Flashcard {
  return { id, topicId, subjectId: getTopic(topicId).subjectId, front, back };
}

export const FLASHCARDS: Flashcard[] = [
  fc("fc-port-1", "port-crase", "Há crase antes de verbo no infinitivo?", "Não. Crase exige artigo feminino, e verbos não admitem artigo: “começou a estudar”."),
  fc("fc-port-2", "port-conc", "“Haver” no sentido de existir: singular ou plural?", "Sempre singular (impessoal): “Havia muitos candidatos”."),
  fc("fc-port-3", "port-interp", "“Ainda que”, “embora” e “mesmo que” expressam…", "Concessão: um fato que poderia impedir, mas não impede, o que se afirma."),
  fc("fc-port-4", "port-pont", "Pode haver vírgula entre sujeito e verbo?", "Não, salvo quando houver termo intercalado entre vírgulas (aposto, adjunto deslocado)."),
  fc("fc-port-5", "port-reg", "“Assistir” no sentido de ver exige qual preposição?", "Preposição “a”: “Assisti ao filme”."),
  fc("fc-const-1", "const-princ", "Fundamentos da República (art. 1º) — mnemônico", "SO-CI-DI-VA-PLU: soberania, cidadania, dignidade da pessoa humana, valores sociais do trabalho e da livre iniciativa, pluralismo político."),
  fc("fc-const-2", "const-rem", "Qual remédio protege a liberdade de locomoção?", "Habeas corpus (art. 5º, LXVIII)."),
  fc("fc-const-3", "const-rem", "Quem pode propor ação popular?", "Qualquer cidadão (art. 5º, LXXIII)."),
  fc("fc-const-4", "const-dir", "Quando se pode entrar numa casa por ordem judicial?", "Somente durante o dia (art. 5º, XI)."),
  fc("fc-const-5", "const-adm", "Princípios expressos do art. 37 (LIMPE)", "Legalidade, Impessoalidade, Moralidade, Publicidade e Eficiência."),
  fc("fc-adm-1", "adm-atos", "Elementos (requisitos) do ato administrativo", "Competência, finalidade, forma, motivo e objeto (COM-FI-FO-M-OB)."),
  fc("fc-adm-2", "adm-atos", "Atributos do ato administrativo", "Presunção de legitimidade, imperatividade, autoexecutoriedade e tipicidade (PATI)."),
  fc("fc-adm-3", "adm-atos", "Revogação × anulação: efeitos", "Revogação: ato válido, mérito, efeitos ex nunc. Anulação: ato ilegal, efeitos ex tunc."),
  fc("fc-adm-4", "adm-atos", "Prazo decadencial para anular atos favoráveis (Lei 9.784/99)", "Cinco anos, salvo comprovada má-fé (art. 54)."),
  fc("fc-adm-5", "adm-poderes", "Poder disciplinar × poder hierárquico", "Disciplinar: apura e pune infrações funcionais. Hierárquico: ordena, coordena, delega, avoca e revê."),
  fc("fc-adm-6", "adm-licit", "Modalidades da Lei 14.133/2021", "Pregão, concorrência, concurso, leilão e diálogo competitivo."),
  fc("fc-rlm-1", "rlm-equiv", "Negação de “p e q”", "“não p OU não q” (De Morgan)."),
  fc("fc-rlm-2", "rlm-equiv", "Contrapositiva de p → q", "¬q → ¬p (é equivalente à original)."),
  fc("fc-rlm-3", "rlm-prop", "Quando a condicional p → q é falsa?", "Somente quando p é V e q é F."),
  fc("fc-rlm-4", "rlm-comb", "Combinação × arranjo", "Combinação: a ordem não importa. Arranjo: a ordem importa."),
  fc("fc-info-1", "info-seg", "Backup incremental × diferencial", "Incremental: desde o último backup de qualquer tipo. Diferencial: desde o último completo."),
  fc("fc-info-2", "info-redes", "O que faz o DNS?", "Traduz nomes de domínio em endereços IP."),
  fc("fc-info-3", "info-plan", "O que significa $A$1?", "Referência absoluta: linha e coluna fixas ao copiar a fórmula."),
  fc("fc-admpub-1", "admpub-modelos", "Três modelos clássicos de administração pública", "Patrimonialista → burocrático → gerencial."),
  fc("fc-admpub-2", "admpub-plan", "SWOT: interno × externo", "Interno: forças e fraquezas. Externo: oportunidades e ameaças."),
  fc("fc-admpub-3", "admpub-qual", "Etapas do PDCA", "Planejar (Plan), Executar (Do), Verificar (Check), Agir (Act)."),
];

const flashcardMap = new Map(FLASHCARDS.map((c) => [c.id, c]));
export function getFlashcard(id: string): Flashcard {
  const c = flashcardMap.get(id);
  if (!c) throw new Error(`Flashcard desconhecido: ${id}`);
  return c;
}

export const SUMMARIES: Summary[] = [
  {
    topicId: "port-interp",
    intro: "Interpretar é compreender o que o texto afirma e o que se pode concluir com segurança a partir dele, sem acrescentar opiniões próprias.",
    keyPoints: [
      "Compreensão: o que está escrito. Interpretação: o que se conclui a partir do que está escrito.",
      "Desconfie de alternativas com palavras absolutas (sempre, nunca, todos) que o texto não sustenta.",
      "Conectivos revelam a lógica do texto: “por isso” (conclusão), “porque” (causa), “embora” (concessão), “mas” (oposição).",
      "Volte ao trecho citado antes de responder: a resposta deve ser comprovável no texto.",
    ],
    attention: "Extrapolar (ir além do texto) e reduzir (ficar com uma parte só) são os erros mais comuns.",
  },
  {
    topicId: "port-conc",
    intro: "Concordância é a harmonia de número e pessoa entre o verbo e o sujeito (verbal) e de gênero e número entre nomes (nominal).",
    keyPoints: [
      "“Haver” (existir/tempo) e “fazer” (tempo) são impessoais: ficam no singular.",
      "“Existir”, “ocorrer” e “acontecer” concordam normalmente com o sujeito.",
      "“Anexo”, “mesmo”, “próprio” e “obrigado” concordam com o nome a que se referem.",
      "“Meio” como advérbio (= um pouco) é invariável: “meio cansada”.",
    ],
    attention: "Com “mais de um”, o verbo fica, em regra, no singular.",
  },
  {
    topicId: "port-crase",
    intro: "Crase é a fusão da preposição “a” com o artigo feminino “a(s)” ou com o “a” inicial de “aquele(a)”.",
    keyPoints: [
      "Teste: troque a palavra feminina por uma masculina. Se aparecer “ao”, há crase.",
      "Não há crase antes de verbos, palavras masculinas, pronomes pessoais e artigos indefinidos.",
      "Locuções femininas adverbiais levam crase: às vezes, à noite, à medida que.",
    ],
  },
  {
    topicId: "port-pont",
    intro: "A pontuação organiza sintaticamente o período e pode alterar o sentido do texto.",
    keyPoints: [
      "Não separe sujeito e verbo, nem verbo e complemento, por vírgula única.",
      "Oração adjetiva explicativa vem entre vírgulas; a restritiva, sem vírgulas.",
      "Adjunto adverbial deslocado pode ser isolado por vírgula (obrigatório quando longo).",
    ],
  },
  {
    topicId: "port-reg",
    intro: "Regência é a relação de dependência entre um termo (verbo ou nome) e seu complemento.",
    keyPoints: [
      "Assistir (ver) e aspirar/visar (almejar) pedem a preposição “a”.",
      "Preferir algo A outra coisa (sem “do que”, sem “mais”).",
      "Obedecer e desobedecer pedem “a”: obedecer ao regulamento.",
    ],
  },
  {
    topicId: "const-princ",
    intro: "Os princípios fundamentais (arts. 1º a 4º) definem a identidade da República.",
    keyPoints: [
      "Fundamentos (art. 1º): soberania, cidadania, dignidade da pessoa humana, valores sociais do trabalho e da livre iniciativa, pluralismo político.",
      "Objetivos (art. 3º) começam com verbos: construir, garantir, erradicar, promover.",
      "Princípios das relações internacionais estão no art. 4º.",
    ],
  },
  {
    topicId: "const-dir",
    intro: "Os direitos e garantias fundamentais (art. 5º e seguintes) protegem a pessoa frente ao Estado e asseguram condições de vida digna.",
    keyPoints: [
      "Legalidade: ninguém é obrigado a fazer ou deixar de fazer algo senão em virtude de lei.",
      "Casa é asilo inviolável: ordem judicial só durante o dia.",
      "Racismo: crime inafiançável e imprescritível, sujeito a reclusão.",
      "Lei penal só retroage para beneficiar o réu.",
    ],
  },
  {
    topicId: "const-rem",
    intro: "Remédios constitucionais são ações para proteger direitos fundamentais.",
    keyPoints: [
      "Habeas corpus: liberdade de locomoção.",
      "Habeas data: conhecer ou retificar informações pessoais.",
      "Mandado de segurança: direito líquido e certo não amparado por HC ou HD.",
      "Mandado de injunção: falta de norma regulamentadora.",
      "Ação popular: qualquer cidadão, contra ato lesivo ao patrimônio público.",
    ],
  },
  {
    topicId: "const-org",
    intro: "A federação brasileira é formada por União, estados, Distrito Federal e municípios, todos autônomos.",
    keyPoints: [
      "Brasília é a capital federal.",
      "Territórios federais integram a União (criação por lei complementar).",
      "O DF não pode ser dividido em municípios.",
    ],
  },
  {
    topicId: "const-adm",
    intro: "O art. 37 da CF traz os princípios e as regras gerais da administração pública.",
    keyPoints: [
      "Princípios expressos: LIMPE.",
      "Acumulação de cargos é vedada, salvo exceções (dois de professor; professor + técnico/científico; dois de saúde com profissão regulamentada).",
      "Investidura em cargo efetivo depende de concurso público.",
    ],
  },
  {
    topicId: "adm-princ",
    intro: "Os princípios orientam toda a atuação administrativa, expressos ou implícitos.",
    keyPoints: [
      "Legalidade estrita: a administração só faz o que a lei permite.",
      "Impessoalidade: finalidade pública e vedação à promoção pessoal.",
      "Autotutela: anular atos ilegais e revogar os inconvenientes (Súmula 473/STF).",
    ],
  },
  {
    topicId: "adm-atos",
    intro: "Ato administrativo é a manifestação unilateral de vontade da administração que produz efeitos jurídicos, sob regime de direito público.",
    keyPoints: [
      "Elementos: competência, finalidade, forma (vinculados), motivo e objeto (podem ser discricionários).",
      "Atributos: presunção de legitimidade, imperatividade, autoexecutoriedade e tipicidade.",
      "Revogação: ato válido, por mérito, efeitos ex nunc. Anulação: ato ilegal, efeitos ex tunc.",
      "Decadência para anular atos favoráveis: 5 anos, salvo má-fé (Lei 9.784/99, art. 54).",
    ],
    attention: "Não confunda elementos (requisitos) com atributos (características). É a pegadinha mais frequente do tema.",
  },
  {
    topicId: "adm-poderes",
    intro: "Os poderes administrativos são instrumentos para que a administração cumpra o interesse público.",
    keyPoints: [
      "Hierárquico: organizar, ordenar, rever, delegar e avocar.",
      "Disciplinar: apurar infrações e punir servidores e particulares com vínculo especial.",
      "De polícia: condicionar e restringir direitos em favor da coletividade.",
      "Regulamentar: editar atos normativos para fiel execução da lei.",
    ],
  },
  {
    topicId: "adm-agentes",
    intro: "Agentes públicos são todos que exercem função pública, ainda que transitoriamente ou sem remuneração.",
    keyPoints: [
      "Estabilidade: 3 anos de efetivo exercício + avaliação especial de desempenho.",
      "Cargo efetivo exige concurso público; cargo em comissão é de livre nomeação e exoneração.",
    ],
  },
  {
    topicId: "adm-licit",
    intro: "A Lei nº 14.133/2021 é a lei geral de licitações e contratos administrativos.",
    keyPoints: [
      "Modalidades: pregão, concorrência, concurso, leilão e diálogo competitivo.",
      "Tomada de preços e convite deixaram de existir.",
      "Procedimentos auxiliares incluem credenciamento, pré-qualificação e sistema de registro de preços.",
    ],
  },
  {
    topicId: "rlm-prop",
    intro: "Proposição é toda sentença declarativa que pode ser classificada como verdadeira ou falsa.",
    keyPoints: [
      "Não são proposições: perguntas, ordens, exclamações e sentenças abertas.",
      "Conjunção (e): só é V se ambas forem V.",
      "Disjunção (ou): só é F se ambas forem F.",
      "Condicional (se… então): só é F em V → F.",
    ],
  },
  {
    topicId: "rlm-equiv",
    intro: "Proposições equivalentes têm a mesma tabela-verdade.",
    keyPoints: [
      "p → q ≡ ¬q → ¬p ≡ ¬p ∨ q.",
      "¬(p ∧ q) ≡ ¬p ∨ ¬q; ¬(p ∨ q) ≡ ¬p ∧ ¬q.",
      "Negação de “todo” é “algum… não”; negação de “algum” é “nenhum”.",
    ],
  },
  {
    topicId: "rlm-porc",
    intro: "Porcentagem é uma razão com denominador 100.",
    keyPoints: [
      "Aumento de x%: multiplique por (1 + x/100). Desconto: (1 − x/100).",
      "Aumentos e descontos sucessivos se multiplicam, não se somam.",
    ],
  },
  {
    topicId: "rlm-comb",
    intro: "Análise combinatória conta agrupamentos sem precisar listá-los.",
    keyPoints: [
      "Permutação: n! (todos os elementos, ordem importa).",
      "Arranjo: A(n,p) = n!/(n−p)! (ordem importa).",
      "Combinação: C(n,p) = n!/[p!(n−p)!] (ordem não importa).",
    ],
  },
  {
    topicId: "info-seg",
    intro: "Segurança da informação protege a confidencialidade, a integridade e a disponibilidade dos dados.",
    keyPoints: [
      "Phishing: engenharia social para roubar dados.",
      "Ransomware: sequestra dados e pede resgate.",
      "2FA: dois fatores de categorias diferentes.",
      "Backup incremental × diferencial: referência ao último backup de qualquer tipo × ao último completo.",
    ],
  },
  {
    topicId: "info-redes",
    intro: "Redes conectam dispositivos para troca de dados; a internet é a rede mundial baseada em TCP/IP.",
    keyPoints: ["DNS traduz nomes em IPs; DHCP atribui IPs.", "HTTPS = HTTP + criptografia TLS.", "Intranet: tecnologia da internet com acesso restrito."],
  },
  {
    topicId: "info-plan",
    intro: "Planilhas organizam dados em células e permitem cálculos com fórmulas e funções.",
    keyPoints: ["Fórmulas começam com “=”.", "$ fixa linha e/ou coluna na cópia.", "Funções básicas: SOMA, MÉDIA, MÁXIMO, MÍNIMO, SE."],
  },
  {
    topicId: "info-so",
    intro: "O sistema operacional gerencia recursos do computador e a organização de arquivos.",
    keyPoints: ["Arquivos de mídias removíveis não vão para a Lixeira.", "Extensões indicam o tipo do arquivo: .pdf, .docx, .xlsx, .exe."],
  },
  {
    topicId: "admpub-modelos",
    intro: "A evolução da administração pública costuma ser explicada em três modelos.",
    keyPoints: [
      "Patrimonialista: confusão entre público e privado.",
      "Burocrático: impessoalidade, hierarquia, formalismo, controle de procedimentos.",
      "Gerencial: resultados, foco no cidadão, controle a posteriori (PDRAE, 1995).",
    ],
  },
  {
    topicId: "admpub-gov",
    intro: "Governança pública é o conjunto de mecanismos para avaliar, direcionar e monitorar a gestão.",
    keyPoints: ["Accountability: prestação de contas e responsabilização.", "Controle social: exercido pela sociedade.", "Transparência ativa (espontânea) × passiva (a pedido)."],
  },
  {
    topicId: "admpub-plan",
    intro: "O planejamento estratégico define aonde a organização quer chegar e como.",
    keyPoints: ["Missão, visão e valores.", "SWOT: interno (forças/fraquezas) e externo (oportunidades/ameaças).", "Níveis: estratégico, tático e operacional."],
  },
  {
    topicId: "admpub-qual",
    intro: "A gestão da qualidade busca melhoria contínua de processos e serviços.",
    keyPoints: ["PDCA: planejar, executar, verificar, agir.", "Ishikawa: causas de um problema por categorias.", "Pareto: poucas causas geram a maioria dos efeitos."],
  },
];

const summaryMap = new Map(SUMMARIES.map((s) => [s.topicId, s]));
export function getSummary(topicId: string): Summary | undefined {
  return summaryMap.get(topicId);
}
