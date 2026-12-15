import Link from "next/link";
import { Container } from "@/components/ui/primitives";

export default function NotFound() {
  return (
    <Container className="py-24">
      <h1 className="text-3xl font-bold">404</h1>
      <p className="mt-2 text-muted">Page not found.</p>
      <Link href="/" className="mt-6 inline-block underline">BUILDERS CLUB</Link>
    </Container>
  );
}
