/**
 * Wireframe UI primitives. Neutral grayscale; all styling via design tokens
 * (src/app/globals.css). Kebl: restyle here and every page follows.
 */
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8", className)}>{children}</div>;
}

export function Section({ id, title, intro, action, children, className }: { id?: string; title?: ReactNode; intro?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section id={id} className={cx("border-t border-line py-12 sm:py-16", className)}>
      <Container>
        {(title || action) && (
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              {title && <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h2>}
              {intro && <p className="mt-2 max-w-2xl text-muted">{intro}</p>}
            </div>
            {action}
          </div>
        )}
        {children}
      </Container>
    </section>
  );
}

export function PageHeader({ title, intro, children }: { title: ReactNode; intro?: ReactNode; children?: ReactNode }) {
  return (
    <header className="border-b border-line bg-surface py-12 sm:py-16">
      <Container>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {intro && <p className="mt-3 max-w-2xl text-lg text-muted">{intro}</p>}
        {children}
      </Container>
    </header>
  );
}

export function Card({ children, className, demo }: { children: ReactNode; className?: string; demo?: boolean }) {
  return <div className={cx("rounded-card border border-line bg-bg p-5", demo && "demo-stripe", className)}>{children}</div>;
}

export function Badge({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "solid" | "outline" }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded px-2 py-0.5 text-xs font-medium uppercase tracking-wide",
        tone === "default" && "bg-surface-2 text-fg",
        tone === "solid" && "bg-accent text-accent-fg",
        tone === "outline" && "border border-line text-muted",
      )}
    >
      {children}
    </span>
  );
}

export function DemoBadge({ label = "DEMO" }: { label?: string }) {
  return (
    <span title="Sample data — not real business results" className="inline-flex items-center rounded border border-dashed border-demo px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-demo">
      {label}
    </span>
  );
}

export function ButtonLink({ href, children, variant = "primary", className }: { href: string; children: ReactNode; variant?: "primary" | "secondary" | "ghost"; className?: string }) {
  return (
    <Link href={href} className={cx(buttonClass(variant), className)}>
      {children}
    </Link>
  );
}

export function buttonClass(variant: "primary" | "secondary" | "ghost" | "danger" = "primary") {
  return cx(
    "inline-flex items-center justify-center gap-2 rounded-card px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50",
    variant === "primary" && "bg-accent text-accent-fg hover:opacity-90",
    variant === "secondary" && "border border-line bg-bg hover:bg-surface",
    variant === "ghost" && "hover:bg-surface",
    variant === "danger" && "border border-fg bg-bg text-fg hover:bg-fg hover:text-bg",
  );
}

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: "primary" | "secondary" | "ghost" | "danger" }) {
  return <button className={cx(buttonClass(variant), className)} {...props} />;
}

/** Neutral placeholder rectangle (no images in the wireframe phase). */
export function Placeholder({ label, className }: { label?: string; className?: string }) {
  return (
    <div className={cx("flex items-center justify-center rounded-card border border-dashed border-line bg-surface text-xs uppercase tracking-widest text-muted", className)}>
      {label ?? "placeholder"}
    </div>
  );
}

export function ProgressBar({ percent, label }: { percent: number; label?: string }) {
  const p = Math.max(0, Math.min(100, percent));
  return (
    <div>
      <div className="h-2 w-full overflow-hidden rounded bg-surface-2" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <div className="h-full bg-accent" style={{ width: `${p}%` }} />
      </div>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded-card border border-dashed border-line p-8 text-center text-sm text-muted">{children}</div>;
}

export function Stat({ label, value, hint, demo, footnote }: { label: ReactNode; value: ReactNode; hint?: ReactNode; demo?: boolean; footnote?: ReactNode }) {
  return (
    <Card demo={demo} className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs uppercase tracking-wide text-muted">{label}</span>
        {demo && <DemoBadge />}
      </div>
      <span className="text-2xl font-semibold tabular-nums">{value}</span>
      {hint && <span className="text-xs text-muted">{hint}</span>}
      {footnote && <span className="mt-auto border-t border-line pt-2 text-[11px] leading-snug text-muted">{footnote}</span>}
    </Card>
  );
}

export function Table({ head, children, className }: { head: ReactNode[]; children: ReactNode; className?: string }) {
  return (
    <div className={cx("overflow-x-auto rounded-card border border-line", className)}>
      <table className="w-full text-left text-sm">
        <thead className="bg-surface text-xs uppercase tracking-wide text-muted">
          <tr>
            {head.map((h, i) => (
              <th key={i} className="whitespace-nowrap px-3 py-2 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cx("px-3 py-2 align-top", className)}>{children}</td>;
}
