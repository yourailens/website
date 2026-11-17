import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/api/admin-auth";
import { CAST_CAST, CAST_EPISODES, CAST_HOME } from "@/data/cast-of-yail";
import {
  deleteCoyailEpisode,
  deleteCoyailPerson,
  getCastOfYail,
  saveCoyailEpisode,
  saveCoyailPerson,
  saveCoyailShow,
} from "@/lib/cast-of-yail/load";
import type { CoyailEpisode, CoyailPerson, CoyailShow } from "@/data/cast-of-yail";

export const dynamic = "force-dynamic";

function refresh() {
  revalidatePath(CAST_HOME);
  revalidatePath(CAST_EPISODES);
  revalidatePath(CAST_CAST);
  revalidatePath(`${CAST_EPISODES}/[slug]`, "page");
}

export async function GET() {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;
  try {
    return NextResponse.json(await getCastOfYail());
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not load" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const body = (await req.json().catch(() => null)) as
    | { op?: string; show?: Partial<CoyailShow>; person?: Partial<CoyailPerson>; episode?: Partial<CoyailEpisode>; id?: string }
    | null;
  if (!body?.op) return NextResponse.json({ error: "Missing action" }, { status: 400 });

  try {
    let focusId = "";
    if (body.op === "save-show") {
      await saveCoyailShow(body.show ?? {});
    } else if (body.op === "save-person") {
      focusId = (await saveCoyailPerson(body.person ?? {})).id;
    } else if (body.op === "delete-person") {
      await deleteCoyailPerson(String(body.id ?? ""));
    } else if (body.op === "save-episode") {
      focusId = (await saveCoyailEpisode(body.episode ?? {})).id;
    } else if (body.op === "delete-episode") {
      await deleteCoyailEpisode(String(body.id ?? ""));
    } else {
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }
    refresh();
    const bundle = await getCastOfYail();
    return NextResponse.json({ ...bundle, focusId });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Could not save" }, { status: 400 });
  }
}
