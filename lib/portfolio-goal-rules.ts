export type PortfolioGoal = "hire" | "clients" | "both" | "brand";

export interface PortfolioGoalRule {
  /** Whether CV upload/auto-fill & CV download slot are relevant. */
  showCv: boolean;
  /** Whether portfolio/project showcase fields are emphasized. */
  showProjects: boolean;
  /** Whether client/inquiry CTA is emphasized. */
  showClientCta: boolean;
  /** Default placeholder for work/profile link input. */
  workLinkPlaceholder: string;
}

export const PORTFOLIO_GOAL_RULES: Record<PortfolioGoal, PortfolioGoalRule> = {
  hire: {
    showCv: true,
    showProjects: true,
    showClientCta: false,
    workLinkPlaceholder: "https://linkedin.com/in/username",
  },
  clients: {
    showCv: false,
    showProjects: true,
    showClientCta: true,
    workLinkPlaceholder: "https://behance.net/username",
  },
  both: {
    showCv: true,
    showProjects: true,
    showClientCta: true,
    workLinkPlaceholder: "https://behance.net/username",
  },
  brand: {
    showCv: false,
    showProjects: false,
    showClientCta: false,
    workLinkPlaceholder: "https://example.com",
  },
};

export function getPortfolioGoalRule(goal?: string | null): PortfolioGoalRule {
  if (goal === "hire" || goal === "clients" || goal === "both" || goal === "brand") {
    return PORTFOLIO_GOAL_RULES[goal];
  }
  return PORTFOLIO_GOAL_RULES.hire;
}
