import { notFound } from "next/navigation";
import ClientWorkPage from "@/components/planner/ClientWorkPage";
import { requirePlannerPage } from "@/lib/planner/auth";
import { getPlannerClientWork } from "@/lib/planner/load";

export const dynamic = "force-dynamic";

export default async function PlannerClientPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requirePlannerPage();
  const { id } = await params;
  const result = await getPlannerClientWork(id, me.is_ceo);
  if (result.missing) return <ClientWorkPage page={null} missing isCeo={me.is_ceo} />;
  if (!result.page) notFound();
  return <ClientWorkPage page={result.page} missing={false} isCeo={me.is_ceo} />;
}
