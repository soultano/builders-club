import { LedgerPage } from "@/components/financials/ledger-page";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  return <LedgerPage title="Expenses" presetType="EXPENSE" sp={await searchParams} />;
}
