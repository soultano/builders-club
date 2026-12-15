import { LedgerPage } from "@/components/financials/ledger-page";

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  return <LedgerPage title="Revenue" presetType="REVENUE" sp={await searchParams} />;
}
