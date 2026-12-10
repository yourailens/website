import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isPlannerClientItemKind } from "@/data/planner";
import { requirePlanner } from "@/lib/planner/auth";
import { createServiceRoleClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const RUN_SQL = "Run supabase/migrations/111_planner_client_work.sql in the Supabase SQL editor.";

const TABLES = {
  items: "planner_client_items",
  links: "planner_client_links",
  groups: "planner_client_prompt_groups",
  prompts: "planner_client_prompts",
} as const;

type Section = keyof typeof TABLES;
type Ctx = { params: Promise<{ id: string; section: string }> };

function tableMissing(message: string) {
  return /does not exist|schema cache/i.test(message);
}

function isSection(value: string): value is Section {
  return value in TABLES;
}

function clean(value: unknown) {
  const text = String(value ?? "").trim();
  return text || null;
}

export async function POST(req: NextRequest, ctx: Ctx) {
  const auth = await requirePlanner();
  if (!auth.ok) return auth.response;
  const { id, section } = await ctx.params;
  if (!isSection(section)) return NextResponse.json({ error: "Unknown section" }, { status: 404 });
  if ((section === "groups" || section === "prompts") && !auth.member.is_ceo) {
    return NextResponse.json({ error: "Only Sushmith can edit prompts" }, { status: 403 });
  }

  const body = (await req.json()) as Record<string, unknown>;
  const row: Record<string, unknown> = { client_id: id };
  if (section === "items") {
    const title = String(body.title ?? "").trim();
    if (!title) return NextResponse.json({ error: "Add a name for this item" }, { status: 400 });
    if (!isPlannerClientItemKind(body.kind)) return NextResponse.json({ error: "Unknown list" }, { status: 400 });
    row.title = title;
    row.kind = body.kind;
    row.created_by = auth.member.id;
  } else if (section === "links") {
    const label = String(body.label ?? "").trim();
    const url = String(body.url ?? "").trim();
    if (!label) return NextResponse.json({ error: "Add a name for this link" }, { status: 400 });
    if (!url) return NextResponse.json({ error: "Add the link" }, { status: 400 });
    row.label = label;
    row.url = url;
    row.created_by = auth.member.id;
  } else if (section === "groups") {
    const name = String(body.name ?? "").trim();
    if (!name) return NextResponse.json({ error: "Add a group name" }, { status: 400 });
    row.name = name;
  } else {
    const title = String(body.title ?? "").trim();
    const prompt = String(body.body ?? "").trim();
    if (!title) return NextResponse.json({ error: "Add a label for this prompt" }, { status: 400 });
    if (!prompt) return NextResponse.json({ error: "Add the prompt" }, { status: 400 });
    const groupId = clean(body.group_id);
    if (groupId && !(await groupBelongs(id, groupId))) {
      return NextResponse.json({ error: "That group is not on this client" }, { status: 400 });
    }
    row.title = title;
    row.body = prompt;
    row.category = clean(body.category);
    row.group_id = groupId;
    row.created_by = auth.member.id;
  }

  const db = createServiceRoleClient();
  const { data, error } = await db.from(TABLES[section]).insert(row).select("id").single();
  if (error) {
    return NextResponse.json({ error: tableMissing(error.message) ? RUN_SQL : error.message }, { status: 400 });
  }
  revalidatePath("/planner/clients");
  revalidatePath(`/planner/clients/${id}`);
  return NextResponse.json({ id: data?.id });
}

async function groupBelongs(clientId: string, groupId: string) {
  const db = createServiceRoleClient();
  const { data } = await db
    .from("planner_client_prompt_groups")
    .select("id")
    .eq("id", groupId)
    .eq("client_id", clientId)
    .maybeSingle();
  return Boolean(data);
}
