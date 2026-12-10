import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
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
type Ctx = { params: Promise<{ id: string; section: string; rowId: string }> };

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

function locked(section: Section, isCeo: boolean) {
  return (section === "groups" || section === "prompts") && !isCeo;
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const auth = await requirePlanner();
  if (!auth.ok) return auth.response;
  const { id, section, rowId } = await ctx.params;
  if (!isSection(section)) return NextResponse.json({ error: "Unknown section" }, { status: 404 });
  if (locked(section, auth.member.is_ceo)) {
    return NextResponse.json({ error: "Only Sushmith can edit prompts" }, { status: 403 });
  }

  const body = (await req.json()) as Record<string, unknown>;
  const patch: Record<string, unknown> = {};
  if (section === "items") {
    if ("title" in body) {
      const title = String(body.title ?? "").trim();
      if (!title) return NextResponse.json({ error: "Add a name for this item" }, { status: 400 });
      patch.title = title;
    }
    if ("done" in body) patch.done = Boolean(body.done);
  } else if (section === "links") {
    if ("label" in body) {
      const label = String(body.label ?? "").trim();
      if (!label) return NextResponse.json({ error: "Add a name for this link" }, { status: 400 });
      patch.label = label;
    }
    if ("url" in body) {
      const url = String(body.url ?? "").trim();
      if (!url) return NextResponse.json({ error: "Add the link" }, { status: 400 });
      patch.url = url;
    }
  } else if (section === "groups") {
    const name = String(body.name ?? "").trim();
    if (!name) return NextResponse.json({ error: "Add a group name" }, { status: 400 });
    patch.name = name;
  } else {
    if ("title" in body) {
      const title = String(body.title ?? "").trim();
      if (!title) return NextResponse.json({ error: "Add a label for this prompt" }, { status: 400 });
      patch.title = title;
    }
    if ("body" in body) {
      const prompt = String(body.body ?? "").trim();
      if (!prompt) return NextResponse.json({ error: "Add the prompt" }, { status: 400 });
      patch.body = prompt;
    }
    if ("category" in body) patch.category = clean(body.category);
    if ("group_id" in body) {
      const groupId = clean(body.group_id);
      if (groupId && !(await groupBelongs(id, groupId))) {
        return NextResponse.json({ error: "That group is not on this client" }, { status: 400 });
      }
      patch.group_id = groupId;
    }
  }
  if (!Object.keys(patch).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  const db = createServiceRoleClient();
  const { error } = await db.from(TABLES[section]).update(patch).eq("id", rowId).eq("client_id", id);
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
  const { id, section, rowId } = await ctx.params;
  if (!isSection(section)) return NextResponse.json({ error: "Unknown section" }, { status: 404 });
  if (locked(section, auth.member.is_ceo)) {
    return NextResponse.json({ error: "Only Sushmith can edit prompts" }, { status: 403 });
  }

  const db = createServiceRoleClient();
  const { error } = await db.from(TABLES[section]).delete().eq("id", rowId).eq("client_id", id);
  if (error) {
    return NextResponse.json({ error: tableMissing(error.message) ? RUN_SQL : error.message }, { status: 400 });
  }
  revalidatePath("/planner/clients");
  revalidatePath(`/planner/clients/${id}`);
  return NextResponse.json({ ok: true });
}
