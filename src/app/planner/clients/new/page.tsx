import ClientCreate from "@/components/planner/ClientCreate";
import { requirePlannerPage } from "@/lib/planner/auth";

export const dynamic = "force-dynamic";

export default async function NewClientPage() {
  await requirePlannerPage();
  return <ClientCreate />;
}
