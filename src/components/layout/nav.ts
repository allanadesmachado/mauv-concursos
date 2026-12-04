import {
  BookOpen,
  BrainCircuit,
  CalendarRange,
  ChartLine,
  FileText,
  LayoutGrid,
  ListChecks,
  Mountain,
  Repeat2,
  Timer,
  UserRound,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  group: "estudo" | "progresso" | "conta";
}

export const NAV: NavItem[] = [
  { href: "/visao-geral", label: "Visão geral", icon: LayoutGrid, group: "estudo" },
  { href: "/planejamento", label: "Meu planejamento", icon: CalendarRange, group: "estudo" },
  { href: "/editais", label: "Editais e concursos", icon: FileText, group: "estudo" },
  { href: "/estudar", label: "Estudar", icon: BookOpen, group: "estudo" },
  { href: "/questoes", label: "Questões", icon: ListChecks, group: "estudo" },
  { href: "/revisoes", label: "Revisões", icon: Repeat2, group: "estudo" },
  { href: "/simulados", label: "Simulados", icon: Timer, group: "estudo" },
  { href: "/intelligence", label: "MAUV Intelligence", icon: BrainCircuit, group: "progresso" },
  { href: "/quest", label: "MAUV Quest", icon: Mountain, group: "progresso" },
  { href: "/desempenho", label: "Meu desempenho", icon: ChartLine, group: "progresso" },
  { href: "/perfil", label: "Meu perfil", icon: UserRound, group: "conta" },
];

/** Destinos fixos da barra inferior no celular. */
export const MOBILE_TABS = ["/visao-geral", "/estudar", "/questoes", "/quest"];
