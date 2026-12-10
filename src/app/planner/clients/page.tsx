import ClientWorkDesk from "@/components/planner/ClientWorkDesk";
import { requirePlannerPage } from "@/lib/planner/auth";
import { listPlannerClients } from "@/lib/planner/load";

export const dynamic = "force-dynamic";

export default async function PlannerClientsPage() {
  await requirePlannerPage();
  const { rows, missing } = await listPlannerClients();
  return <ClientWorkDesk clients={rows} missing={missing} />;
}
