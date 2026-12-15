/**
 * PURE disclosure rules for public financial data.
 *
 * Global level (public_disclosure_settings) per figure:
 *   FULL       → exact totals AND time series AND per-project breakdown
 *   AGGREGATED → exact period total only (no series, no per-project)
 *   PRIVATE    → hidden
 *
 * Project level (projects.financial_disclosure), only when the global level is FULL:
 *   FULL       → project shown individually (if project is PUBLIC)
 *   AGGREGATED → only inside its category bucket
 *   PRIVATE    → only inside "Undisclosed"
 */
export type Level = "FULL" | "AGGREGATED" | "PRIVATE";

export function showTotal(level: Level) {
  return level !== "PRIVATE";
}
export function showSeries(level: Level) {
  return level === "FULL";
}
export function showBreakdown(level: Level) {
  return level === "FULL";
}

export type ProjectFigure = {
  projectId: string;
  name: string;
  slug: string;
  visibility: "PUBLIC" | "UNLISTED" | "PRIVATE";
  disclosure: Level;
  categorySlug: string | null;
  categoryName: string | null;
  value: number;
};

export type PublicBreakdown = {
  projects: { name: string; slug: string; value: number }[];
  categories: { slug: string; name: string; value: number }[];
  undisclosed: number;
};

export function buildPublicBreakdown(figures: ProjectFigure[]): PublicBreakdown {
  const projects: PublicBreakdown["projects"] = [];
  const cats = new Map<string, { slug: string; name: string; value: number }>();
  let undisclosed = 0;
  for (const f of figures) {
    const publicProject = f.visibility === "PUBLIC";
    if (f.disclosure === "PRIVATE" || !publicProject) {
      undisclosed += f.value;
      continue;
    }
    if (f.disclosure === "FULL") projects.push({ name: f.name, slug: f.slug, value: f.value });
    const slug = f.categorySlug ?? "other";
    const c = cats.get(slug) ?? { slug, name: f.categoryName ?? "Other", value: 0 };
    c.value += f.value;
    cats.set(slug, c);
  }
  return {
    projects: projects.sort((a, b) => b.value - a.value),
    categories: [...cats.values()].sort((a, b) => b.value - a.value),
    undisclosed,
  };
}
