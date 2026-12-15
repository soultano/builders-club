export default function Forbidden() {
  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-semibold">403 — Not allowed</h1>
      <p className="mt-2 text-muted">Your role does not include the permission required for this page. Ask a SUPER_ADMIN to grant it in Users &amp; Permissions.</p>
    </div>
  );
}
