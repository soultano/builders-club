import type { KnowledgeArticle } from "./types";
import { article as claudeMaxing } from "./claude-maxing";
import { article as vibeCoding } from "./vibe-coding";
import { article as aiAgentsForBusiness } from "./ai-agents-for-business";
import { article as aiTargeting } from "./ai-targeting";
import { article as claudeCodeMvp } from "./claude-code-mvp";

export type { ArticleBlock, ArticleLocaleContent, KnowledgeArticle } from "./types";

export const knowledgeArticles: KnowledgeArticle[] = [
  claudeMaxing,
  vibeCoding,
  aiAgentsForBusiness,
  aiTargeting,
  claudeCodeMvp,
];

export function getKnowledgeArticle(slug: string): KnowledgeArticle | undefined {
  return knowledgeArticles.find((article) => article.slug === slug);
}
