import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import { CAREERS_HOME, type CareersPage, type CareersRole } from "@/data/careers";
import {
  deleteCareersRole,
  getCareers,
  reorderCareersRoles,
  saveCareersPage,
  saveCareersRole,
} from "@/lib/careers/load";

export const dynamic = "force-dynamic";

function refresh() {
  revalidatePath(CAREERS_HOME);
  revalidatePath(`${CAREERS_HOME}/[slug]`, "page");
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json(await getCareers());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not load" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as
    | { op?: string; page?: Partial<CareersPage>; role?: Partial<CareersRole>; id?: string; ids?: unknown }
    | null;
  if (!body?.op) return NextResponse.json({ error: "Missing action" }, { status: 400 });

  try {
    let focusId = "";
    if (body.op === "save-page") {
      await saveCareersPage(body.page ?? {});
    } else if (body.op === "save-role") {
      focusId = (await saveCareersRole(body.role ?? {})).id;
    } else if (body.op === "delete-role") {
      await deleteCareersRole(String(body.id ?? ""));
    } else if (body.op === "reorder-roles") {
      if (!Array.isArray(body.ids)) return NextResponse.json({ error: "Missing role order" }, { status: 400 });
      await reorderCareersRoles(body.ids.map((id) => String(id)));
    } else {
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
    refresh();
    const bundle = await getCareers();
    return NextResponse.json(focusId ? { ...bundle, focusId } : bundle);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not save" }, { status: 400 });
  }
}
