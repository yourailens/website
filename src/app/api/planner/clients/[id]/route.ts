import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requirePlanner } from "@/lib/planner/auth";
import { getPlannerClientWork } from "@/lib/planner/load";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const RUN_SQL = "Run supabase/migrations/111_planner_client_work.sql in the Supabase SQL editor.";

type Ctx = { params: Promise<{ id: string }> };

function tableMissing(message: string) {
  return /does not exist|schema cache/i.test(message);
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  const auth = await requirePlanner();
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  try {
    const result = await getPlannerClientWork(id, auth.member.is_ceo);
    if (result.missing) return NextResponse.json({ error: RUN_SQL }, { status: 400 });
    if (!result.page) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(result.page);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Failed to load client" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const auth = await requirePlanner();
  if (!auth.ok) return auth.response;
  const { id } = await ctx.params;
  const body = (await req.json()) as Record<string, unknown>;
  const name = String(body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "Client name required" }, { status: 400 });

  const db = createServiceRoleClient();
  const { error } = await db.from("planner_clients").update({ name }).eq("id", id);
  if (error) {
    return NextResponse.json({ error: tableMissing(error.message) ? RUN_SQL : error.message }, { status: 400 });
  }
  revalidatePath("/planner/clients");
  revalidatePath(`/planner/clients/${id}`);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const auth = await requirePlanner();
  if (!auth.ok) return auth.response;
  if (!auth.member.is_ceo) {
    return NextResponse.json({ error: "Only Sushmith can remove a client" }, { status: 403 });
  }
  const { id } = await ctx.params;
  const db = createServiceRoleClient();
  const { error } = await db.from("planner_clients").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: tableMissing(error.message) ? RUN_SQL : error.message }, { status: 400 });
  }
  revalidatePath("/planner/clients");
  revalidatePath(`/planner/clients/${id}`);
  return NextResponse.json({ ok: true });
}
