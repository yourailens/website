import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requirePlanner } from "@/lib/planner/auth";
import { listPlannerClients } from "@/lib/planner/load";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const RUN_SQL = "Run supabase/migrations/111_planner_client_work.sql in the Supabase SQL editor.";

function tableMissing(message: string) {
  return /does not exist|schema cache/i.test(message);
}

export async function GET() {
  const auth = await requirePlanner();
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json(await listPlannerClients());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to load clients" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requirePlanner();
  if (!auth.ok) return auth.response;
  const body = (await req.json()) as Record<string, unknown>;
  const name = String(body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "Client name required" }, { status: 400 });

  const db = createServiceRoleClient();
  const { data, error } = await db
    .from("planner_clients")
    .insert({ name, created_by: auth.member.id })
    .select("id")
    .single();
  if (error) {
    return NextResponse.json({ error: tableMissing(error.message) ? RUN_SQL : error.message }, { status: 400 });
  }
  revalidatePath("/planner/clients");
  return NextResponse.json({ id: data?.id });
}
