import type { DiscoveryDomain } from "./types";
export const DISCOVERY_DOMAINS: { id: DiscoveryDomain; label: string; subdomains: string[]; optional?: boolean }[] = [
  { id: "rest", label: "Rest & energy", subdomains: ["breaks", "stimulation", "recovery", "solitude", "enjoyment", "change"] },
  { id: "time", label: "Time & routines", subdomains: ["planning", "pace", "priorities", "transitions", "habits", "change"] },
  { id: "values", label: "Values & priorities", subdomains: ["tradeoffs", "autonomy", "quality", "friction", "change", "principles"] },
  { id: "relationships", label: "Relationships", subdomains: ["support", "scheduling", "communication", "boundaries", "connection", "change", "solitude"] },
  { id: "work", label: "Work & collaboration", subdomains: ["focus", "collaboration", "feedback", "ambition", "communication", "change", "environment", "motivation"] },
  { id: "learning", label: "Learning & curiosity", subdomains: ["starting", "practice", "explanations", "challenge", "curiosity", "feedback", "change"] },
  { id: "money", label: "Money & consumption", subdomains: ["purchasing", "repair", "borrowing", "priorities", "enjoyment", "planning", "tradeoffs", "change"] },
  { id: "food", label: "Food & senses", subdomains: ["novelty", "texture", "preparation", "flavor", "habits", "curiosity", "comfort", "change"] },
  { id: "culture", label: "Culture & belonging", subdomains: ["exploration", "traditions", "stories", "music", "communication", "change", "arts"] },
  { id: "play", label: "Play & humor", subdomains: ["humor", "cooperation", "games", "competition", "fairness", "groups", "change"] },
  { id: "creativity", label: "Creativity & making", subdomains: ["starting", "making", "experimenting", "finishing", "planning", "inspiration", "process", "change"] },
  { id: "childhood", label: "Childhood & change", subdomains: ["interests", "change", "ordinary_memories", "play", "learning"], optional: true },
  { id: "uncertainty", label: "Uncertainty & courage", subdomains: ["support", "surprise", "small_steps", "decisions", "risk", "change"], optional: true },
  { id: "community", label: "Ethics & community", subdomains: ["fairness", "contribution", "reciprocity", "sustainability", "cooperation", "belonging", "change"] },
  { id: "places", label: "Places & environment", subdomains: ["comfort", "home", "travel", "outdoors", "interests", "navigation", "change"] },
  { id: "movement", label: "Movement & comfort", subdomains: ["comfort", "rest", "enjoyment", "habits", "activity", "learning", "boundaries", "change"] },
  { id: "digital", label: "Digital life", subdomains: ["attention", "channels", "privacy", "information", "habits", "boundaries", "change"] },
  { id: "future", label: "Future & goals", subdomains: ["goals", "progress", "experiments", "planning", "habits", "ambition", "change", "motivations"] },
  { id: "home", label: "Home & space", subdomains: ["space", "belongings", "atmosphere", "habits", "relationships", "change"] },
  { id: "style", label: "Style & expression", subdomains: ["clothing", "expression", "comfort", "identity", "change"] },
  { id: "nature", label: "Nature & outdoors", subdomains: ["outdoors", "seasons", "weather", "enjoyment", "settings", "change"] },
];
export function discoveryDomain(value: unknown): DiscoveryDomain | null {
  return typeof value === "string" && DISCOVERY_DOMAINS.some(domain => domain.id === value) ? value as DiscoveryDomain : null;
}
export function discoveryDomainLabel(value: string): string { return DISCOVERY_DOMAINS.find(domain => domain.id === value)?.label ?? "Your interests"; }
