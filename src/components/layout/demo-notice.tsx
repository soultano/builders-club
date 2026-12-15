import { Container, DemoBadge } from "@/components/ui/primitives";

/** Page-level banner shown whenever the page renders any DEMO rows. */
export function DemoNotice({ show, text, label }: { show: boolean; text: string; label: string }) {
  if (!show) return null;
  return (
    <div className="demo-stripe border-b border-dashed border-demo bg-surface" role="note">
      <Container className="flex items-center gap-3 py-2 text-xs text-muted">
        <DemoBadge label={label} />
        <span>{text}</span>
      </Container>
    </div>
  );
}
